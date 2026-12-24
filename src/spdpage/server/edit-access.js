// Editing needs a signed-in user. With Homepage's own login switched on, that login is enough. Without it,
// an edit password is chosen in the browser on first use, so no environment variable has to be added.
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "crypto";
import { existsSync } from "fs";
import { join } from "path";
import { promisify } from "util";

import { DATA_DIR, readJson, writeAtomic } from "spdpage/server/store";
import { isAuthEnabled } from "utils/env";

const derive = promisify(scrypt);
const FILE = join(DATA_DIR, "edit-access.json");
const COOKIE = "spdpage_edit";
const LIFETIME = 30 * 24 * 60 * 60;
const MAX_FAILURES = 5;
const WINDOW = 60_000;
export const MIN_PASSWORD = 8;

let failures = [];
let settingUp = false;

export function resetFailures() {
  failures = [];
}

function stored() {
  const data = readJson(FILE);
  return data?.salt && data?.hash && data?.secret ? data : null;
}

function same(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function sign(expires, secret) {
  return createHmac("sha256", secret).update(String(expires)).digest("hex");
}

function cookieValue(req) {
  const header = req.headers?.cookie ?? "";
  const part = header.split(";").find((item) => item.trim().startsWith(`${COOKIE}=`));
  return part ? part.trim().slice(COOKIE.length + 1) : "";
}

export function canEdit(req) {
  if (isAuthEnabled()) return true; // the request already passed Homepage's login in withAuth
  const data = stored();
  const [expires, signature] = cookieValue(req).split(".");
  if (!data || !expires || !signature || Number(expires) * 1000 < Date.now()) return false;
  return same(signature, sign(expires, data.secret));
}

export function accessState(req) {
  if (canEdit(req)) return "open";
  // A damaged file must not reopen the first-use setup to whoever comes along.
  return existsSync(FILE) ? "locked" : "setup";
}

function setCookie(req, res, value, age) {
  const https = String(req.headers?.["x-forwarded-proto"] ?? "").split(",")[0] === "https";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE}=${value}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Strict${https ? "; Secure" : ""}`,
  );
}

function startSession(req, res, secret) {
  const expires = Math.floor(Date.now() / 1000) + LIFETIME;
  setCookie(req, res, `${expires}.${sign(expires, secret)}`, LIFETIME);
}

const allowed = (password) => typeof password === "string" && password.length >= MIN_PASSWORD && password.length <= 200;

// The new secret signs everyone else out.
async function write(req, res, password) {
  const salt = randomBytes(16).toString("hex");
  const secret = randomBytes(32).toString("hex");
  const hash = (await derive(password, salt, 64)).toString("hex");
  writeAtomic(FILE, JSON.stringify({ salt, hash, secret }), 0o600);
  startSession(req, res, secret);
}

// With Homepage's own login there is no edit password to change.
export const hasPassword = () => !isAuthEnabled() && stored() !== null;

export async function setup(req, res, password) {
  if (settingUp || existsSync(FILE)) return "exists";
  if (!allowed(password)) return "short";
  settingUp = true;
  try {
    await write(req, res, password);
    return "ok";
  } finally {
    settingUp = false;
  }
}

// An open session is not enough: the present password is asked for again.
export async function changePassword(req, res, password, next) {
  if (!hasPassword()) return "wrong";
  if (!allowed(next)) return "short";
  const result = await unlock(req, res, password);
  if (result !== "ok") return result;
  await write(req, res, next);
  return "ok";
}

export async function unlock(req, res, password) {
  const now = Date.now();
  failures = failures.filter((time) => now - time < WINDOW);
  if (failures.length >= MAX_FAILURES) return "wait";
  const data = stored();
  if (!data || typeof password !== "string" || password.length > 200) return "wrong";
  failures.push(now); // counted before the slow hash, so parallel guesses cannot slip through
  const hash = (await derive(password, data.salt, 64)).toString("hex");
  if (!same(hash, data.hash)) return "wrong";
  failures = [];
  startSession(req, res, data.secret);
  return "ok";
}

export function lock(req, res) {
  setCookie(req, res, "", 0);
}

// A custom header makes browsers ask permission before a cross-site request, and we never grant it.
export function requireEdit(handler) {
  return async function editHandler(req, res) {
    if (req.headers?.["x-spdpage"] !== "1") return res.status(403).json({ error: "Missing request header" });
    if (!canEdit(req)) return res.status(401).json({ error: "Editing is locked", access: accessState(req) });
    return handler(req, res);
  };
}
