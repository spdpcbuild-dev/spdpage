// Themes made in the theme editor, each a folder in config/themes as one made by hand.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, unlinkSync } from "fs";
import { join } from "path";

import { slugOf } from "spdpage/family";
import { normalizeOwn, ownCss } from "spdpage/own-theme";
import {
  CUSTOM_THEME_DIR,
  listThemes,
  readJson,
  uploadPattern,
  WALLPAPER_DIR,
  writeAtomic,
} from "spdpage/server/store";
import { EditError } from "spdpage/server/yaml-text";

const MAX_THEMES = 20;
const idPattern = /^own-[a-z0-9-]{1,34}$/;

const isOwn = (id) => idPattern.test(id ?? "") && Boolean(listThemes().find((theme) => theme.id === id)?.own);

function freeId(name) {
  const known = new Set(existsSync(CUSTOM_THEME_DIR) ? readdirSync(CUSTOM_THEME_DIR) : []);
  const base = `own-${slugOf(name) || "theme"}`;
  for (let number = 1; ; number += 1) {
    const id = number === 1 ? base : `${base}-${number}`;
    if (!known.has(id)) return id;
  }
}

// "wallpaper": the name of a built-in one, "upload:<file>" to take a copy, "file:<name>" for the copy that is
// already with the theme, or nothing.
export function saveOwnTheme({ id, name, values, wallpaper }) {
  const title = typeof name === "string" ? name.trim().slice(0, 40) : "";
  if (!title) throw new EditError("name");
  if (id && !isOwn(id)) throw new EditError("changed");
  if (!id && listThemes().filter((theme) => theme.own).length >= MAX_THEMES) throw new EditError("tooManyThemes");
  const wanted = id || freeId(title);
  const folder = join(CUSTOM_THEME_DIR, wanted);
  mkdirSync(folder, { recursive: true });

  const [kind, file] = String(wallpaper ?? "").split(":");
  let picture = null;
  if (kind === "upload" && uploadPattern.test(file) && existsSync(join(WALLPAPER_DIR, file))) {
    copyFileSync(join(WALLPAPER_DIR, file), join(folder, file));
    picture = file;
  } else if (kind === "file" && uploadPattern.test(file) && existsSync(join(folder, file))) picture = file;
  else if (kind === "builtin" && /^[a-z0-9-]{1,40}$/.test(file)) picture = file;

  const own = normalizeOwn(values);
  const before = readJson(join(folder, "theme.json"));
  const info = { name: title, mode: own.mode, wallpaper: picture, order: 50, own, before: before?.wallpaper ?? null };
  writeAtomic(join(folder, "theme.css"), ownCss(own), 0o664);
  writeAtomic(join(folder, "theme.json"), `${JSON.stringify(info, null, 2)}\n`, 0o664);
  // The picture used before stays, so that the last change can be taken back.
  readdirSync(folder)
    .filter((entry) => uploadPattern.test(entry) && ![picture, info.before].includes(entry))
    .forEach((entry) => unlinkSync(join(folder, entry)));
  return wanted;
}

export function deleteOwnTheme(id) {
  if (!isOwn(id)) throw new EditError("changed");
  rmSync(join(CUSTOM_THEME_DIR, id), { recursive: true, force: true });
}
