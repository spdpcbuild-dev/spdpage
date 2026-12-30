import { nameList, normalizeMenuOrder } from "./menu-order";

export const scales = [80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 140, 150]; // percent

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
  apiState: "problems",
  attention: "show",
  preview: "click",
  uptime: "show",
  // As a new monitor of Uptime Kuma has them, in seconds
  uptimeEvery: 60,
  uptimeRetries: 0,
  uptimeRetryEvery: 60,
  uptimeTimeout: 48,
  news: "show",
  newsAbout: ["downloads", "breaks", "disks", "updates"],
  updates: "show",
  dozzleLink: "", // where a newer version leads; empty means the link of the Dozzle tile
  updatesOf: {}, // the container of a tile chosen by hand: "[group, name]" and its name, or "-" for none
  attentionAbout: ["apps", "widgets", "downloads", "requests", "offline", "temperature", "disk", "smart"],
  tiles: "fill",
  linksView: "small",
  linksAlign: "left",
  menuOpens: "drop",
  menuOrder: null, // of the bookmarks menu, when it differs from that of the page
  linksKept: [], // names of bookmarks put in a group by hand, so that sorting leaves them there
  clock: "auto",
  scale: 100,
  styles: [], // looks saved under a name: theme, wallpaper, blur, dim and icons
  style: "", // the name of the one chosen last
};

const choices = {
  icons: ["color", "tile", "glass", "flat", "tint"],
  layout: ["rows", "columns"],
  bookmarks: ["above", "below", "bottom"],
  hosts: ["panel", "classic"],
  hostCharts: ["day", "live"],
  diskSpace: ["used", "free"],
  status: ["hide", "dot", "time"],
  apiState: ["problems", "always", "never"], // the mark that tells whether a widget gets its data
  attention: ["show", "hide"],
  preview: ["off", "click", "hover"], // the whole tile, when the one on the page is short
  uptime: ["show", "hide"],
  news: ["show", "hide"],
  updates: ["show", "hide"],
  tiles: ["fill", "even"],
  linksView: ["small", "large", "single"],
  linksAlign: ["left", "center", "right"],
  menuOpens: ["drop", "window"],
  clock: ["auto", "24", "12"],
  searchPlace: ["row", "name", "off"], // among the header widgets, beside the page name, or nowhere
  searchSize: ["icon", "short", "large", "fill"],
  headerRow: ["split", "left", "center", "right"],
};

// What the mark "Needs attention" can watch.
export const attentionKinds = [
  "apps",
  "widgets",
  "downloads",
  "requests",
  "offline",
  "cpu",
  "ram",
  "temperature",
  "disk",
  "smart",
];

// What "Since the last visit" can tell.
export const newsKinds = ["downloads", "breaks", "disks", "updates"];

// Numbers about availability: the least and the most.
export const uptimeLimits = {
  uptimeEvery: [20, 3600],
  uptimeRetries: [0, 10],
  uptimeRetryEvery: [20, 3600],
  uptimeTimeout: [1, 120],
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

export const lookKeys = ["theme", "wallpaper", "blur", "dim", "icons"];
export const lookOf = (appearance) => Object.fromEntries(lookKeys.map((key) => [key, appearance[key]]));

function normalizeStyles(value) {
  const seen = new Set();
  return (Array.isArray(value) ? value : [])
    .map((style) => ({
      name: String(style?.name ?? "")
        .trim()
        .slice(0, 40),
      ...lookOf(normalizeAppearance({ ...style, styles: undefined })),
    }))
    .filter(({ name }) => name && !seen.has(name) && seen.add(name))
    .slice(0, 30);
}

function normalizeUpdatesOf(value) {
  const entries = Object.entries(value && typeof value === "object" ? value : {});
  return Object.fromEntries(
    entries
      .filter(([key, name]) => key.length < 500 && typeof name === "string" && name && name.length < 300)
      .slice(0, 500),
  );
}

export const webAddress = /^https?:\/\/[^\s/]\S{0,300}$/i;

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
  Object.entries(uptimeLimits).forEach(([key, [least, most]]) => {
    result[key] = Math.max(least, clamp(source[key] ?? base[key], most, base[key]));
  });
  const dozzle = typeof source.dozzleLink === "string" ? source.dozzleLink.trim() : null;
  if (dozzle === "" || webAddress.test(dozzle ?? "")) result.dozzleLink = dozzle.replace(/\/+$/, "");
  if (source.updatesOf !== undefined) result.updatesOf = normalizeUpdatesOf(source.updatesOf);
  if (Array.isArray(source.newsAbout)) result.newsAbout = newsKinds.filter((kind) => source.newsAbout.includes(kind));
  if (source.styles !== undefined) result.styles = normalizeStyles(source.styles);
  if (typeof source.style === "string") result.style = source.style.trim().slice(0, 40);
  if (scales.includes(Number(source.scale))) result.scale = Number(source.scale);
  if (source.menuOrder !== undefined) result.menuOrder = normalizeMenuOrder(source.menuOrder);
  if (Array.isArray(source.attentionAbout)) {
    // The first 1.0.8-dev had one kind for all about hosts, and widgets together with applications.
    const chosen = source.attentionAbout.includes("hosts")
      ? [...source.attentionAbout, "widgets", "offline", "temperature", "disk", "smart"]
      : source.attentionAbout;
    result.attentionAbout = attentionKinds.filter((kind) => chosen.includes(kind));
  }
  if (source.linksKept !== undefined) result.linksKept = nameList(source.linksKept);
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
