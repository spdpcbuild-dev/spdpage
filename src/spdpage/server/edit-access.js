// Editing needs a signed-in user. With Homepage's own login switched on, that login is enough. Without it,
// the first edit password is claimed using a one-time code available only on the server.
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "crypto";
import {
  closeSync,
  existsSync,
  fsyncSync,
  linkSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "fs";
import { join } from "path";
import { promisify } from "util";

import { DATA_DIR, readJson, writeAtomic } from "spdpage/server/store";
import { isAuthEnabled } from "utils/env";

const derive = promisify(scrypt);
const FILE = join(DATA_DIR, "edit-access.json");
const CODE_FILE = join(DATA_DIR, "setup-code");
const COOKIE = "spdpage_edit";
const LIFETIME = 30 * 24 * 60 * 60;
const MAX_FAILURES = 5;
const WINDOW = 60_000;
export const MIN_PASSWORD = 8;

let failures = [];
let codeFailures = [];
let settingUp = false;

export function resetFailures() {
  failures = [];
  codeFailures = [];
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

// Publish a complete new file without overwriting an existing file, even if a different
// module instance or process handles another request. A crash may leave an unlinked temporary
// file, never a partial credential at its canonical path.
function writeExclusive(file, content) {
  mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  const temporary = `${file}.${randomBytes(8).toString("hex")}.tmp`;
  const fd = openSync(temporary, "wx", 0o600);
  try {
    try {
      writeFileSync(fd, content);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    linkSync(temporary, file);
    return true;
  } catch (error) {
    if (error.code === "EEXIST") return false;
    throw error;
  } finally {
    unlinkSync(temporary);
  }
}

// Never return the code through HTTP. Only the server operator can read this private file.
function ensureSetupCode() {
  if (isAuthEnabled() || existsSync(FILE)) return null;
  if (!existsSync(CODE_FILE)) writeExclusive(CODE_FILE, `${randomBytes(24).toString("hex")}\n`);
  const info = lstatSync(CODE_FILE);
  if (!info.isFile() || (info.mode & 0o077) !== 0 || info.size !== 49) return null;
  const code = readFileSync(CODE_FILE, "utf8").trim();
  return /^[a-f0-9]{48}$/.test(code) ? code : null;
}

export function accessState(req) {
  if (canEdit(req)) return "open";
  // A damaged password file must not reopen setup. An unavailable code also cannot authorize it.
  if (existsSync(FILE)) return "locked";
  try {
    ensureSetupCode();
  } catch {
    // Read-only dashboard access must keep working. POST setup reports the unavailable code.
  }
  return "setup";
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
async function credentials(password) {
  const salt = randomBytes(16).toString("hex");
  const secret = randomBytes(32).toString("hex");
  const hash = (await derive(password, salt, 64)).toString("hex");
  return { salt, hash, secret };
}

async function write(req, res, password) {
  const data = await credentials(password);
  writeAtomic(FILE, JSON.stringify(data), 0o600);
  startSession(req, res, data.secret);
}

// With Homepage's own login there is no edit password to change.
export const hasPassword = () => !isAuthEnabled() && stored() !== null;

export async function setup(req, res, password, code) {
  if (isAuthEnabled() || settingUp || existsSync(FILE)) return "exists";
  if (!allowed(password)) return "short";
  const now = Date.now();
  codeFailures = codeFailures.filter((time) => now - time < WINDOW);
  if (codeFailures.length >= MAX_FAILURES) return "wait";
  try {
    const expected = ensureSetupCode();
    if (!expected) return "setupUnavailable";
    if (typeof code !== "string" || code.length > 128 || !same(code.trim(), expected)) {
      codeFailures.push(now);
      return "setupCodeWrong";
    }
  } catch {
    return "setupUnavailable";
  }
  settingUp = true;
  try {
    const data = await credentials(password);
    if (!writeExclusive(FILE, JSON.stringify(data))) return "exists";
    // The password file now independently prevents reuse of the code. Remove the code if
    // possible; the documented local reset also removes both files, including a stale code.
    try {
      unlinkSync(CODE_FILE);
    } catch {
      // The completed password still wins.
    }
    codeFailures = [];
    startSession(req, res, data.secret);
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
