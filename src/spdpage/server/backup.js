// One ZIP with the whole setup. Passwords and API keys are left out of the YAML files; on request they travel
// in secrets.json, encrypted with a password chosen for the backup.
import { createCipheriv, createDecipheriv, randomBytes, scrypt } from "crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { extname } from "path";
import { promisify } from "util";

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

import { normalize as normalizeAlerts, publicAlerts, readAlerts, withoutIncomplete } from "spdpage/server/alerts";
import { editable, locate, open, readRaw, writeFiles } from "spdpage/server/config-files";
import { EditError, mask, parse, protect, unmask, unprotect } from "spdpage/server/yaml-text";

const derive = promisify(scrypt);
const MAX_TOTAL = 200 * 1024 * 1024;
const folders = [
  {
    path: "themes",
    pattern: /^themes\/[a-z0-9][a-z0-9-]{0,39}\/(icons\/)?[\w-]+\.(css|json|svg|png|jpe?g|webp|woff2)$/,
  },
  { path: "public/icons", pattern: /^public\/icons\/[\w][\w .-]*\.(svg|png|jpe?g|webp|gif|ico)$/ },
  { path: "public/images", pattern: /^public\/images\/(?!solisquad\.svg$)[\w][\w .-]*\.(svg|png|jpe?g|webp|gif)$/ },
  { path: "spdpage/icons", pattern: /^spdpage\/icons\/[a-f0-9]{16}\.(png|jpg|webp|gif|ico|svg)$/ },
  { path: "spdpage/note-images", pattern: /^spdpage\/note-images\/[a-f0-9]{24}\.jpg$/ },
  { path: "spdpage/wallpapers", pattern: /^spdpage\/wallpapers\/[a-f0-9]{16}\.(jpg|png|webp)$/ },
];
const appearance = "spdpage/appearance.json";
const alerts = "spdpage/alerts.json";
// Retired embedded notepad: archive existing data unchanged for migration or rollback.
// This is passive backup compatibility; no note API, viewer, editor, or data deletion.
const legacyNotes = "spdpage/notes.json";
const pages = "spdpage/pages.json";
const discoverySettings = "spdpage/discovery-settings.json";
const discoveryState = "spdpage/discovery-state.json";
const isYaml = (name) => name.endsWith(".yaml");
const allowed = (name) =>
  editable.includes(name) ||
  [appearance, alerts, legacyNotes, pages, discoverySettings, discoveryState].includes(name) ||
  folders.some((folder) => folder.pattern.test(name));

function walk(folder) {
  if (!existsSync(locate(folder))) return [];
  return readdirSync(locate(folder), { withFileTypes: true }).flatMap((entry) => {
    const name = `${folder}/${entry.name}`;
    if (entry.isDirectory()) return walk(name);
    return entry.isFile() ? [name] : [];
  });
}

async function encrypt(data, password) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", await derive(password, salt, 32), iv);
  const content = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  const text = (buffer) => buffer.toString("base64");
  return JSON.stringify({ salt: text(salt), iv: text(iv), tag: text(cipher.getAuthTag()), content: text(content) });
}

async function decrypt(json, password) {
  try {
    const { salt, iv, tag, content } = Object.fromEntries(
      Object.entries(JSON.parse(json)).map(([key, value]) => [key, Buffer.from(value, "base64")]),
    );
    if (tag.length !== 16) throw new Error("tag");
    const decipher = createDecipheriv("aes-256-gcm", await derive(password, salt, 32), iv, { authTagLength: 16 });
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(content), decipher.final()]).toString("utf8"));
  } catch {
    throw new EditError("backupPassword");
  }
}

export async function createBackup(password) {
  const files = {};
  const secrets = {};
  editable
    .filter((name) => existsSync(locate(name)))
    .forEach((name) => {
      const masked = open(name);
      files[name] = strToU8(isYaml(name) ? unprotect(masked.text) : masked.text);
      if (masked.secrets.length) secrets[name] = masked.secrets.map(unprotect);
    });
  const others = [
    appearance,
    legacyNotes,
    pages,
    discoverySettings,
    ...folders.flatMap((folder) => walk(folder.path)),
  ].filter((name) => allowed(name) && existsSync(locate(name)));
  if (existsSync(locate(alerts))) {
    files[alerts] = strToU8(JSON.stringify(publicAlerts(), null, 2));
    secrets[alerts] = readAlerts();
  }
  if (existsSync(locate(discoveryState))) {
    const current = JSON.parse(readRaw(discoveryState));
    // An archived widget may have credentials. Keep its original YAML only inside an encrypted backup.
    secrets[discoveryState] = current;
    const visible = structuredClone(current);
    Object.values(visible.records ?? {}).forEach((record) => delete record.archive);
    files[discoveryState] = strToU8(JSON.stringify(visible, null, 2));
  }
  let total = 0;
  others.forEach((name) => {
    total += statSync(locate(name)).size;
    if (total > MAX_TOTAL) throw new EditError("tooLarge");
    files[name] = readFileSync(locate(name));
  });
  files["manifest.json"] = strToU8(
    JSON.stringify({ app: "SPDpage", format: 1, created: new Date().toISOString(), keys: Boolean(password) }, null, 2),
  );
  if (password) files["secrets.json"] = strToU8(await encrypt(secrets, password));
  const packed = Object.fromEntries(
    Object.entries(files).map(([name, data]) => [
      name,
      [data, { level: [".png", ".jpg", ".webp", ".woff2"].includes(extname(name)) ? 0 : 6 }],
    ]),
  );
  return Buffer.from(zipSync(packed));
}

function unpack(buffer) {
  let total = 0;
  let files;
  try {
    files = unzipSync(buffer, {
      filter: (file) => {
        if (!allowed(file.name) && !["manifest.json", "secrets.json"].includes(file.name)) return false;
        total += file.originalSize;
        if (total > MAX_TOTAL) throw new EditError("tooLarge");
        return true;
      },
    });
  } catch (error) {
    throw error instanceof EditError ? error : new EditError("notBackup");
  }
  try {
    const manifest = JSON.parse(strFromU8(files["manifest.json"]));
    if (manifest.app !== "SPDpage" || manifest.format !== 1) throw new Error("format");
    return { manifest, files };
  } catch {
    throw new EditError("notBackup");
  }
}

// A key missing from the backup is taken from the file in use, if that file has the same key in the same place.
function secretPlaces(text) {
  const places = new Map();
  const visit = (value, path) => {
    if (typeof value === "string") {
      const marks = value.match(/__SPDPAGE_SECRET_(\d+)__/g) ?? [];
      marks.forEach((mark) => places.set(mark, path));
    } else if (value && typeof value === "object") {
      Object.entries(value).forEach(([key, item]) => {
        // Entries of a list are known by name, so a moved tile still finds its key.
        const name = Array.isArray(value) && item && typeof item === "object" ? Object.keys(item)[0] : key;
        visit(item, `${path}/${name}`);
      });
    }
  };
  visit(parse(text).toJS(), "");
  return places;
}

function restoreYaml(name, text, secrets) {
  const source = protect(text);
  if (secrets) return { text: unprotect(unmask(source, (secrets[name] ?? []).map(protect))), missing: 0 };
  let kept = new Map();
  let current = { secrets: [] };
  try {
    current = mask(protect(readRaw(name)));
    kept = new Map(
      [...secretPlaces(current.text)].map(([mark, place]) => [place, current.secrets[mark.match(/\d+/)[0]]]),
    );
  } catch {
    // the file in use is damaged: nothing to take over
  }
  const places = secretPlaces(source);
  let missing = 0;
  const result = source.replace(/__SPDPAGE_SECRET_\d+__/g, (mark) => {
    const value = kept.get(places.get(mark));
    if (value === undefined) missing += 1;
    return value ?? '""';
  });
  return { text: unprotect(result), missing };
}

export async function restoreBackup(buffer, { password, write }) {
  const { manifest, files } = unpack(buffer);
  const encrypted = files["secrets.json"];
  let secrets = null;
  if (encrypted && password) secrets = await decrypt(strFromU8(encrypted), password);
  const changes = {};
  const list = [];
  let missing = 0;
  Object.entries(files)
    .filter(([name]) => allowed(name))
    .forEach(([name, data]) => {
      let content = Buffer.from(data);
      if (isYaml(name)) {
        const restored = restoreYaml(name, strFromU8(data), secrets);
        parse(protect(restored.text));
        missing += restored.missing;
        content = Buffer.from(restored.text);
      }
      if (name === discoveryState) {
        const restored = secrets?.[discoveryState] ?? JSON.parse(strFromU8(data));
        Object.values(restored.records ?? {}).forEach((record) => {
          delete record.absentSince;
          delete record.absentScans;
        });
        // Do not immediately remove entries or replay parked notifications after importing state.
        restored.last = null;
        restored.notices?.forEach((notice) => {
          notice.delivery = {};
        });
        content = Buffer.from(JSON.stringify(restored, null, 2));
      }
      if (name === discoverySettings) {
        const restored = JSON.parse(strFromU8(data));
        // A new installation might be connected to another proxy. The owner must enable discovery again.
        content = Buffer.from(JSON.stringify({ ...restored, enabled: false }, null, 2));
      }
      if (name === alerts) {
        // Without the password the tokens in use are kept.
        const tokens = secrets?.[alerts] ? normalizeAlerts(secrets[alerts]) : readAlerts();
        const settings = withoutIncomplete(normalizeAlerts(JSON.parse(strFromU8(data)), tokens));
        content = Buffer.from(`${JSON.stringify(settings, null, 2)}\n`);
      }
      const target = locate(name);
      const state = !existsSync(target) ? "new" : readFileSync(target).equals(content) ? "same" : "changed";
      list.push({ name, state });
      if (state !== "same") changes[name] = content;
    });
  if (write) {
    writeFiles(changes);
  }
  return { created: manifest.created, hasKeys: Boolean(encrypted), unlocked: Boolean(secrets), missing, files: list };
}
