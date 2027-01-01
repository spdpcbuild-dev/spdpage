export const ITEMS = 6; // in one list of a tile
export const MOST = 10; // rows or photos that a tile may be told to show
export const PHOTOS = 30; // photos read at once, so that a tall tile has something to fill itself with

// How many the owner chose for a tile; null when nothing sensible was chosen.
export function countOf(widget, most, name = "showCount") {
  const count = Math.floor(Number(widget[name]));
  return count > 0 ? Math.min(count, most) : null;
}

// Switched off by the owner, unlike a number that was never chosen.
export const isOff = (value) => String(value) === "0";

// Speedtest history always has a fixed limit, with every integer selectable.
export const speedtestCount = (widget) => countOf(widget, MOST) ?? 5;
