import contrast from "./icon-contrast.json";
import packed from "./icon-names.json";

// The names in the bundled icon pack, from https://github.com/homarr-labs/dashboard-icons (Apache-2.0).
export const iconNames = packed.split(" ");
const names = new Set(iconNames);

export const hasIcon = (name) => names.has(name);

// "plex", "plex.png", "plex.svg" and "plex.webp" are all one icon of the pack; other forms are not from it.
export function packName(icon) {
  if (/^(https?:|\/|mdi-|si-|sh-)/.test(icon)) return null;
  const name = icon.replace(/\.(png|svg|webp)$/i, "").toLowerCase();
  return hasIcon(name) ? name : null;
}

export const iconUrl = (name, mask = false) =>
  `/api/spdpage/icon/${encodeURIComponent(name)}${mask ? ".mask" : ""}.webp`;

// A black drawing on a dark page is swapped for its light variant; "" asks for a thin edge around it.
export function readable(name, mode) {
  const swaps = contrast[mode];
  return swaps && Object.hasOwn(swaps, name) ? swaps[name] : name;
}
