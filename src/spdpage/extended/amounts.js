export const ITEMS = 6; // in one list of a tile
export const MOST = 20; // rows that a tile may be told to show
export const PHOTOS = 30; // photos read at once, so that a tall tile has something to fill itself with

// How many the owner chose for a tile; null when nothing sensible was chosen.
export function countOf({ showCount }, most) {
  const count = Math.floor(Number(showCount));
  return count > 0 ? Math.min(count, most) : null;
}
