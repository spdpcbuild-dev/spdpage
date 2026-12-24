// Shared by the server and the browser.
export const defaults = {
  theme: "nebula",
  wallpaper: "theme",
  blur: 16,
  dim: 15,
  icons: "color",
  layout: "rows",
  bookmarks: "menu",
  hosts: "panel",
  searchTop: "auto",
  searchBox: "full",
  status: "dot",
  tiles: "fill",
  linksView: "small",
  places: {},
};

const choices = {
  icons: ["color", "tile", "glass", "flat", "tint"],
  layout: ["rows", "columns"],
  bookmarks: ["menu", "sections"],
  hosts: ["panel", "classic"],
  status: ["hide", "dot", "time"],
  tiles: ["fill", "even"],
  linksView: ["small", "large", "single"],
  searchTop: ["auto", "off", "icon", "short", "full"],
  searchBox: ["full", "short", "off"],
};

const wallpaperPattern = /^(theme|config|none|builtin:[a-z0-9-]{1,40}|upload:[a-f0-9]{16}\.(jpg|png|webp))$/;
export const idPattern = /^[a-z0-9][a-z0-9-]{0,39}$/;

// Where each group of bookmarks stands: "menu", "top", "start", "end" or "after:Name of a section".
const placePattern = /^(menu|top|start|end|after:.{1,120})$/s;

function readPlaces(places) {
  return Object.fromEntries(
    Object.entries(places)
      .filter(([name, place]) => name.length <= 120 && typeof place === "string" && placePattern.test(place))
      .slice(0, 100),
  );
}

function clamp(value, max, fallback) {
  const number = Number(value);
  return value !== null && value !== "" && Number.isFinite(number)
    ? Math.min(max, Math.max(0, Math.round(number)))
    : fallback;
}

// Unknown keys are dropped and bad values fall back, so a hand-edited file can never break the page.
export function normalizeAppearance(input, base = defaults) {
  const source = input && typeof input === "object" ? input : {};
  const result = {
    ...base,
    blur: clamp(source.blur ?? base.blur, 40, base.blur),
    dim: clamp(source.dim ?? base.dim, 80, base.dim),
  };
  if (typeof source.theme === "string" && idPattern.test(source.theme)) result.theme = source.theme;
  if (typeof source.wallpaper === "string" && wallpaperPattern.test(source.wallpaper)) {
    result.wallpaper = source.wallpaper;
  }
  Object.entries(choices).forEach(([key, allowed]) => {
    if (allowed.includes(source[key])) result[key] = source[key];
  });
  if (source.places && typeof source.places === "object" && !Array.isArray(source.places)) {
    result.places = readPlaces(source.places);
  }
  return result;
}

// Without a choice of its own a group follows the general setting.
export const placeOf = (appearance, name) =>
  appearance.places?.[name] ?? (appearance.bookmarks === "sections" ? "end" : "menu");
