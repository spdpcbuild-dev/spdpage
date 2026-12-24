// Backups made by the clock into config/spdpage/backups. Off until switched on under Edit > Backup.
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync } from "fs";
import { join } from "path";

import { createBackup } from "spdpage/server/backup";
import { SAVED } from "spdpage/server/shared";
import { DATA_DIR, readJson, writeAtomic } from "spdpage/server/store";
import { EditError } from "spdpage/server/yaml-text";

const FILE = join(DATA_DIR, "auto-backup.json");
export const BACKUP_DIR = join(DATA_DIR, "backups");
const pattern = /^spdpage-\d{4}-\d\d-\d\d-\d{4}\.zip$/;
export const defaults = { on: false, every: "day", weekday: 1, hour: 3, keep: 7, password: "", zone: "UTC", last: "" };

const whole = (value, low, high, fallback) => {
  const number = Math.round(Number(value));
  return value !== "" && value !== null && Number.isFinite(number) ? Math.min(high, Math.max(low, number)) : fallback;
};

function validZone(zone) {
  try {
    return Boolean(new Intl.DateTimeFormat("en", { timeZone: zone }));
  } catch {
    return false;
  }
}

function normalize(input, saved = defaults) {
  const source = input && typeof input === "object" ? input : {};
  return {
    on: typeof source.on === "boolean" ? source.on : saved.on,
    every: ["day", "week"].includes(source.every) ? source.every : saved.every,
    weekday: whole(source.weekday ?? null, 0, 6, saved.weekday),
    hour: whole(source.hour ?? null, 0, 23, saved.hour),
    keep: whole(source.keep ?? null, 1, 90, saved.keep),
    password:
      typeof source.password === "string" && source.password !== SAVED ? source.password.slice(0, 200) : saved.password,
    zone: typeof source.zone === "string" && source.zone && validZone(source.zone) ? source.zone : saved.zone,
    last: saved.last,
  };
}

const stored = () => {
  const data = readJson(FILE);
  return { ...normalize(data), last: typeof data?.last === "string" ? data.last : "" };
};
const store = (settings) => writeAtomic(FILE, `${JSON.stringify(settings, null, 2)}\n`, 0o600);

export function listBackups() {
  try {
    return readdirSync(BACKUP_DIR)
      .filter((name) => pattern.test(name))
      .sort()
      .reverse()
      .map((name) => {
        const { size, mtimeMs } = statSync(join(BACKUP_DIR, name));
        return { name, size, time: mtimeMs };
      });
  } catch {
    return [];
  }
}

export function publicAutoBackup() {
  const { last, ...settings } = stored();
  return { settings: { ...settings, password: settings.password ? SAVED : "" }, files: listBackups() };
}

export function saveAutoBackup(input) {
  const next = normalize(input, stored());
  if (next.password && next.password.length < 8) throw new EditError("short");
  store(next);
}

function local(now, zone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour), minute: parts.minute };
}

// The date of the latest moment a backup was due. A server that was off at that hour makes it up later.
export function dueDate({ every, weekday, hour, zone }, now) {
  const today = local(now, zone);
  for (let back = 0; back < 8; back += 1) {
    const day = new Date(`${today.date}T12:00:00Z`);
    day.setUTCDate(day.getUTCDate() - back);
    const passed = back > 0 || today.hour >= hour;
    if (passed && (every === "day" || day.getUTCDay() === weekday)) return day.toISOString().slice(0, 10);
  }
  return "";
}

export async function makeBackup(now = Date.now()) {
  const settings = stored();
  const { date, hour, minute } = local(now, settings.zone);
  const zip = await createBackup(settings.password || null);
  mkdirSync(BACKUP_DIR, { recursive: true, mode: 0o700 });
  const file = join(BACKUP_DIR, `spdpage-${date}-${String(hour).padStart(2, "0")}${minute}.zip`);
  writeAtomic(file, zip, 0o600);
  chmodSync(file, 0o600);
  listBackups()
    .slice(settings.keep)
    .forEach(({ name }) => unlinkSync(join(BACKUP_DIR, name)));
}

export async function checkBackup(now = Date.now()) {
  const settings = stored();
  if (!settings.on) return false;
  const due = dueDate(settings, now);
  if (!due || due <= settings.last) return false;
  // Noted first: a backup that cannot be made is tried again at the next date, not every minute.
  store({ ...settings, last: due });
  await makeBackup(now);
  return true;
}

function locate(name) {
  if (typeof name !== "string" || !pattern.test(name)) throw new EditError("shape");
  const file = join(BACKUP_DIR, name);
  if (!existsSync(file)) throw new EditError("shape");
  return file;
}
export const readBackup = (name) => readFileSync(locate(name));
export const deleteBackup = (name) => unlinkSync(locate(name));
