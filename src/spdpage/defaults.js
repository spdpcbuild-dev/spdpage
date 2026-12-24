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
  hostCharts: "day",
  hostsEvery: 0, // seconds between readings of the hosts; 0 is the usual, sparing way
  searchPlace: "row",
  searchSize: "fill",
  headerRow: "split",
  status: "dot",
  tiles: "fill",
  linksView: "small",
  linksAlign: "left",
};

const choices = {
  icons: ["color", "tile", "glass", "flat", "tint"],
  layout: ["rows", "columns"],
  bookmarks: ["above", "below", "bottom"],
  hosts: ["panel", "classic"],
  hostCharts: ["day", "live"],
  diskSpace: ["used", "free"],
  status: ["hide", "dot", "time"],
  tiles: ["fill", "even"],
  linksView: ["small", "large", "single"],
  linksAlign: ["left", "center", "right"],
  searchPlace: ["row", "name", "off"], // among the header widgets, beside the page name, or nowhere
  searchSize: ["icon", "short", "large", "fill"],
  headerRow: ["split", "left", "center", "right"],
};

const wallpaperPattern = /^(theme|config|none|builtin:[a-z0-9-]{1,40}|upload:[a-f0-9]{16}\.(jpg|png|webp))$/;
export const idPattern = /^[a-z0-9][a-z0-9-]{0,39}$/;

// Values written by versions before 0.9.8.
const formerBookmarks = { menu: "above", sections: "bottom" };

// Up to 1.0.2 place and size of the search field were mixed in two settings, which could contradict each other.
function formerSearch({ searchTop, searchBox, searchPlace }) {
  if (searchPlace || !(searchTop || searchBox)) return {};
  if (["icon", "short", "full"].includes(searchTop)) {
    return { searchPlace: "name", searchSize: searchTop === "full" ? "large" : searchTop };
  }
  const size = searchBox === "short" ? "short" : "fill";
  if (searchBox !== "off") return { searchPlace: "row", searchSize: size };
  return searchTop === "off" ? { searchPlace: "off" } : { searchPlace: "name", searchSize: "icon" };
}

function clamp(value, max, fallback) {
  const number = Number(value);
  return value !== null && value !== "" && Number.isFinite(number)
    ? Math.min(max, Math.max(0, Math.round(number)))
    : fallback;
}

// Unknown keys are dropped and bad values fall back, so a hand-edited file can never break the page.
export function normalizeAppearance(input, base = defaults) {
  const given = input && typeof input === "object" ? input : {};
  const source = { ...given, ...formerSearch(given) };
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
  if (Object.hasOwn(formerBookmarks, source.bookmarks)) result.bookmarks = formerBookmarks[source.bookmarks];
  return result;
}
