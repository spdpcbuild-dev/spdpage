import { randomBytes } from "crypto";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "fs";
import { join } from "path";

import { defaults, idPattern, normalizeAppearance } from "spdpage/defaults";
import { normalizeOwn, ownFromCss } from "spdpage/own-theme";
import { CONF_DIR, getSettings } from "utils/config/config";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

export const DATA_DIR = join(CONF_DIR, "spdpage");
export const WALLPAPER_DIR = join(DATA_DIR, "wallpapers");
export const CUSTOM_THEME_DIR = join(CONF_DIR, "themes");
const BUILTIN_THEME_DIR = join(process.cwd(), "public", "spdpage", "themes");
const APPEARANCE_FILE = join(DATA_DIR, "appearance.json");

export const uploadPattern = /^[a-f0-9]{16}\.(jpg|png|webp)$/;

export function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") logger.error("Could not read %s: %s", file, error.message);
    return null;
  }
}

// Write next to the target and rename, so a crash cannot leave a half-written file.
// An existing file keeps its permissions; a new one is closed to other users, because YAML files hold passwords.
export function writeAtomic(file, content, mode = 0o660) {
  mkdirSync(join(file, ".."), { recursive: true });
  const permissions = existsSync(file) ? statSync(file).mode & 0o777 : mode;
  const temporary = `${file}.${randomBytes(4).toString("hex")}.tmp`;
  try {
    writeFileSync(temporary, content, { mode: 0o600 });
    chmodSync(temporary, permissions);
    renameSync(temporary, file);
  } catch (error) {
    if (existsSync(temporary)) unlinkSync(temporary);
    throw error;
  }
}

function readText(file) {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

function themesIn(directory, custom) {
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isDirectory() && idPattern.test(entry.name))
    .filter((entry) => existsSync(join(directory, entry.name, "theme.css")))
    .map((entry) => {
      const id = entry.name;
      const base = custom ? `/api/spdpage/theme/${id}` : `/spdpage/themes/${id}`;
      const info = readJson(join(directory, id, "theme.json")) ?? {};
      let icons = [];
      try {
        icons = readdirSync(join(directory, id, "icons"))
          .filter((name) => /^[a-z0-9-]+\.svg$/.test(name))
          .map((name) => name.slice(0, -4));
      } catch {
        // icons are optional
      }
      return {
        id,
        name: typeof info.name === "string" ? info.name.slice(0, 40) : id,
        mode: info.mode === "light" ? "light" : "dark",
        wallpaper:
          typeof info.wallpaper === "string" && /^[\w-]+(\.(webp|png|jpe?g))?$/.test(info.wallpaper)
            ? info.wallpaper
            : null,
        order: Number.isFinite(info.order) ? info.order : 100,
        base,
        colour: ownFromCss(readText(join(directory, id, "theme.css"))).base, // of the page, for the browser's own bars
        // Colours chosen in the theme editor; a theme written by hand has none and is not edited there.
        own: custom && info.own ? normalizeOwn(info.own) : null,
        // The browser asks again for the colours only when they changed.
        stamp: custom ? Math.round(statSync(join(directory, id, "theme.css")).mtimeMs) : 0,
        icons,
        custom,
      };
    });
}

export function listThemes() {
  const custom = themesIn(CUSTOM_THEME_DIR, true);
  const overridden = new Set(custom.map((theme) => theme.id));
  return [...themesIn(BUILTIN_THEME_DIR, false).filter((theme) => !overridden.has(theme.id)), ...custom].sort(
    (a, b) => a.order - b.order || a.name.localeCompare(b.name),
  );
}

export function listUploads() {
  try {
    return readdirSync(WALLPAPER_DIR).filter((name) => uploadPattern.test(name));
  } catch {
    return [];
  }
}

export function configWallpaper(settings) {
  const background = settings?.background;
  const image = background && typeof background === "object" ? background.image : background;
  return typeof image === "string" && image ? image : null;
}

// Only the choices, for work that repeats every few seconds.
export function readChoices() {
  let preset;
  try {
    preset = getSettings()?.spdpage;
  } catch {
    // a damaged settings.yaml is reported elsewhere
  }
  return normalizeAppearance(readJson(APPEARANCE_FILE), normalizeAppearance(preset, defaults));
}

export function readAppearance(settings) {
  const themes = listThemes();
  // settings.yaml may preset the look: `spdpage: { theme: orbit }`
  const preset = normalizeAppearance(settings?.spdpage, defaults);
  const appearance = normalizeAppearance(readJson(APPEARANCE_FILE), preset);
  if (appearance.theme !== "classic" && !themes.some((theme) => theme.id === appearance.theme)) {
    appearance.theme = themes.some((theme) => theme.id === defaults.theme)
      ? defaults.theme
      : (themes[0]?.id ?? "classic");
  }
  const uploads = listUploads();
  if (appearance.wallpaper.startsWith("upload:") && !uploads.includes(appearance.wallpaper.slice(7))) {
    appearance.wallpaper = "theme";
  }
  appearance.styles = appearance.styles.map((style) =>
    style.wallpaper.startsWith("upload:") && !uploads.includes(style.wallpaper.slice(7))
      ? { ...style, wallpaper: "theme" }
      : style,
  );
  return { appearance, themes, uploads, configWallpaper: configWallpaper(settings) };
}

export function saveAppearance(input, settings) {
  const { appearance: current, themes } = readAppearance(settings);
  const next = normalizeAppearance(input, current);
  if (next.theme !== "classic" && !themes.some((theme) => theme.id === next.theme)) next.theme = current.theme;
  writeAtomic(APPEARANCE_FILE, `${JSON.stringify(next, null, 2)}\n`);
  // A new wallpaper of one's own replaces the earlier ones, so they do not pile up on the disk.
  // Those of saved styles stay.
  const pages = readJson(join(DATA_DIR, "pages.json"))?.pages; // of the family, see family.js
  const used = [next, ...next.styles, ...(Array.isArray(pages) ? pages : [])].map((look) => look?.wallpaper);
  if (next.wallpaper.startsWith("upload:")) {
    listUploads()
      .filter((name) => !used.includes(`upload:${name}`))
      .forEach((name) => {
        try {
          unlinkSync(join(WALLPAPER_DIR, name));
        } catch (error) {
          logger.error("Could not remove an old wallpaper: %s", error.message);
        }
      });
  }
  return next;
}
