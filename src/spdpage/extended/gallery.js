// How photos stand in the place they have: whole rows without holes, each photo as close to a square as it can be.
export const GAP = 6;
const USUAL = 96; // the side of a photo when nothing else decides

const across = (width) => Math.max(1, Math.floor((width + GAP) / (USUAL + GAP)));
const side = (width) => (width + GAP) / across(width);

// The least height of the gallery: so many rows that the photos keep their usual size.
export function heightFor(count, width) {
  const rows = Math.ceil(count / across(width));
  return Math.round(rows * side(width) - GAP);
}

// Without a chosen number: as many as fill the place at the usual size.
export function fitting(width, height) {
  return across(width) * Math.max(1, Math.round((height + GAP) / side(width)));
}

// Photos in each row, from the top. Rows differ by one photo at most, the fuller ones stand lower.
export function rowsFor(count, width, height) {
  let best = null;
  for (let rows = 1; rows <= count; rows += 1) {
    const tall = (height - (rows - 1) * GAP) / rows;
    const least = Math.floor(count / rows);
    const sizes = Array.from({ length: rows }, (_, row) => least + (row >= rows - (count % rows) ? 1 : 0));
    const off = sizes.reduce(
      (sum, size) => sum + size * Math.abs(Math.log((width - (size - 1) * GAP) / size / Math.max(1, tall))),
      0,
    );
    if (!best || off < best.off - 0.001) best = { off, sizes };
  }
  return best?.sizes ?? [];
}
