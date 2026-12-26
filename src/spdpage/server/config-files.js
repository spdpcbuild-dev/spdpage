import { createHash } from "crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "fs";
import { dirname, join } from "path";

import { DATA_DIR, writeAtomic } from "spdpage/server/store";
import { EditError, mask, parse, protect, unmask, unprotect } from "spdpage/server/yaml-text";
import { CONF_DIR } from "utils/config/config";
import { invalidateDashboardData } from "utils/config/dashboard";

const HISTORY_DIR = join(DATA_DIR, "history");
const KEEP = 50;

export const structured = ["services.yaml", "bookmarks.yaml", "settings.yaml", "widgets.yaml", "hosts.yaml"];
export const editable = [...structured, "docker.yaml", "kubernetes.yaml", "proxmox.yaml", "custom.css", "custom.js"];

// "public/icons/a.png" is Homepage's folder for own icons (/app/public/icons); everything else is in the config folder.
export const locate = (name) => (name.startsWith("public/") ? join(process.cwd(), name) : join(CONF_DIR, name));

export function readRaw(name) {
  const file = locate(name);
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

export function revision(names = structured) {
  const hash = createHash("sha256");
  names.forEach((name) => hash.update(`${name}\0${readRaw(name)}\0`));
  return hash.digest("hex").slice(0, 24);
}

// Text for editing: secrets and variables replaced by placeholders.
export function open(name) {
  const raw = readRaw(name);
  if (!name.endsWith(".yaml")) return { text: raw, secrets: [] };
  return mask(protect(raw));
}

export function close(name, text, secrets) {
  if (!name.endsWith(".yaml")) return text;
  const result = unmask(protect(text), secrets);
  parse(result); // nothing invalid is ever written
  return unprotect(result);
}

export function historyEntries() {
  try {
    return readdirSync(HISTORY_DIR)
      .filter((name) => /^\d{13}-\d{3}$/.test(name))
      .sort();
  } catch {
    return [];
  }
}

// `changes`: { "services.yaml": "new text" or a Buffer or null to delete }. Keeps the previous versions for undo.
export function writeFiles(changes) {
  const entries = Object.entries(changes).filter(([name, content]) => {
    const file = locate(name);
    if (content === null) return existsSync(file);
    return !existsSync(file) || !readFileSync(file).equals(Buffer.from(content));
  });
  if (!entries.length) return [];
  const now = Date.now();
  let number = 0;
  let folder;
  do {
    folder = join(HISTORY_DIR, `${now}-${String(number).padStart(3, "0")}`);
    number += 1;
  } while (existsSync(folder));
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const created = [];
  entries.forEach(([name]) => {
    const file = locate(name);
    if (!existsSync(file)) created.push(name);
    else {
      mkdirSync(dirname(join(folder, "files", name)), { recursive: true });
      writeFileSync(join(folder, "files", name), readFileSync(file), { mode: 0o600 });
    }
  });
  writeFileSync(join(folder, "created.json"), JSON.stringify(created), { mode: 0o600 });
  const written = [];
  try {
    entries.forEach(([name, content]) => {
      const file = locate(name);
      if (content === null) unlinkSync(file);
      else writeAtomic(file, content, name === "spdpage/discovery-state.json" ? 0o600 : undefined);
      written.push(name);
    });
  } catch (error) {
    // Roll back successful writes in this batch if a later one failed. If recovery itself fails,
    // leave the complete history snapshot in place for recovery instead of deleting it.
    try {
      written.reverse().forEach((name) => {
        if (created.includes(name)) unlinkSync(locate(name));
        else
          writeAtomic(
            locate(name),
            readFileSync(join(folder, "files", name)),
            name === "spdpage/discovery-state.json" ? 0o600 : undefined,
          );
      });
      rmSync(folder, { recursive: true, force: true });
    } catch {
      invalidateDashboardData();
    }
    throw error;
  }
  historyEntries()
    .slice(0, -KEEP)
    .forEach((name) => rmSync(join(HISTORY_DIR, name), { recursive: true, force: true }));
  invalidateDashboardData();
  return entries.map(([name]) => name);
}

function filesBelow(folder, prefix = "") {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesBelow(join(folder, entry.name), `${prefix}${entry.name}/`) : [`${prefix}${entry.name}`],
  );
}

export function undo() {
  const last = historyEntries().at(-1);
  if (!last) throw new EditError("nothing");
  const folder = join(HISTORY_DIR, last);
  const names = filesBelow(join(folder, "files"));
  names.forEach((name) => writeAtomic(locate(name), readFileSync(join(folder, "files", name))));
  JSON.parse(readFileSync(join(folder, "created.json"), "utf8")).forEach((name) => {
    const file = locate(name);
    if (existsSync(file)) unlinkSync(file);
  });
  rmSync(folder, { recursive: true, force: true });
  invalidateDashboardData();
  return names;
}
