// Shared by the server and the browser.
export const defaults = {
  theme: "nebula",
  wallpaper: "theme",
  blur: 16,
  dim: 15,
  icons: "color",
  layout: "rows",
  bookmarks: "above",
  hosts: "panel",
  diskSpace: "used",
  hostsEvery: 0, // seconds between readings of the hosts; 0 is the usual, sparing way
  searchTop: "auto",
  searchBox: "full",
  headerRow: "split",
  status: "dot",
  tiles: "fill",
  linksView: "small",
};

const choices = {
  icons: ["color", "tile", "glass", "flat", "tint"],
  layout: ["rows", "columns"],
  bookmarks: ["above", "below", "bottom"],
  hosts: ["panel", "classic"],
  diskSpace: ["used", "free"],
  status: ["hide", "dot", "time"],
  tiles: ["fill", "even"],
  linksView: ["small", "large", "single"],
  searchTop: ["auto", "off", "icon", "short", "full"],
  searchBox: ["full", "short", "off"],
  headerRow: ["split", "left", "center", "right"],
};

const wallpaperPattern = /^(theme|config|none|builtin:[a-z0-9-]{1,40}|upload:[a-f0-9]{16}\.(jpg|png|webp))$/;
export const idPattern = /^[a-z0-9][a-z0-9-]{0,39}$/;

// Values written by versions before 0.9.8.
const formerBookmarks = { menu: "above", sections: "bottom" };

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
    hostsEvery: clamp(source.hostsEvery ?? base.hostsEvery, 10, base.hostsEvery),
  };
  if (typeof source.theme === "string" && idPattern.test(source.theme)) result.theme = source.theme;
  if (typeof source.wallpaper === "string" && wallpaperPattern.test(source.wallpaper)) {
    result.wallpaper = source.wallpaper;
  }
  Object.entries(choices).forEach(([key, allowed]) => {
    if (allowed.includes(source[key])) result[key] = source[key];
  });
  // Search has one place: beside the page name (icon, short, full), among the header widgets (auto) or none (off).
  // Before 1.0.3 two settings could contradict each other.
  if (result.searchTop === "off" && result.searchBox !== "off") result.searchTop = "auto";
  else if (result.searchTop === "auto" && result.searchBox === "off") {
    Object.assign(result, { searchTop: "icon", searchBox: "short" });
  }
  if (Object.hasOwn(formerBookmarks, source.bookmarks)) result.bookmarks = formerBookmarks[source.bookmarks];
  return result;
}
