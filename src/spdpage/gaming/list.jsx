// A list of a tile: its columns leave as few holes as they can, and its rows take the free height of the tile.
import { Children, useLayoutEffect, useRef, useState } from "react";

import { useSized } from "../extended/full";

const LEAST = 230;
const GAP = 14;

// As many columns as fit, unless with fewer of them the last line is fuller: four games stand 2 + 2, not 3 + 1.
export function listColumns(count, width) {
  const most = Math.max(1, Math.min(count, Math.floor((width + GAP) / (LEAST + GAP))));
  let best = most;
  const fill = (columns) => (count % columns || columns) / columns;
  for (let columns = most - 1; columns > 1; columns -= 1) if (fill(columns) > fill(best)) best = columns;
  return best;
}

// Small pictures in as few lines as let them stay readable.
export function pictureColumns(count, width, least = 40, gap = 5) {
  const most = Math.max(1, Math.floor((width + gap) / (least + gap)));
  return Math.ceil(count / Math.ceil(count / most));
}

export function useWidth() {
  const area = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const { current } = area;
    if (!current) return undefined;
    const measure = () => setWidth(current.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watcher = new ResizeObserver(measure);
    watcher.observe(current);
    return () => watcher.disconnect();
  }, []);
  return [area, width];
}

// Lines of a list that fit in a height, at least so many as it has to show.
export const linesFor = (height, row, least, all) =>
  Math.min(all, Math.max(least, row > 0 ? Math.floor((height + 1) / row) : least));

// `usual`: how many rows a list without a chosen number asks room for. It shows more when the tile is higher.
export function List({ count, usual, children, ...rest }) {
  const area = useRef(null);
  const sized = useSized();
  const measured = sized || usual !== undefined;
  const [{ width, height, row }, setSize] = useState({ width: 0, height: 0, row: 0 });
  useLayoutEffect(() => {
    const { current } = area;
    const measure = () =>
      setSize((last) => {
        const next = { width: current.clientWidth, height: measured ? current.clientHeight : 0, row: 0 };
        if (!measured) return last.width === next.width && last.height === 0 && last.row === 0 ? last : next;
        // The words decide how low a row can be. The highest one seen at this width stays, so nothing jumps.
        const poster = current.dataset.shape === "poster" ? 60 : 36;
        const words = [...current.querySelectorAll(".gaming-words")].map((item) => item.offsetHeight);
        if (current.dataset.extendedRows) {
          words.push(...[...current.querySelectorAll(":scope > li > small")].map((item) => item.offsetHeight));
        }
        next.row = Math.max(last.width === next.width ? last.row : 0, poster + 10, ...words.map((high) => high + 10));
        return ["width", "height", "row"].every((key) => last[key] === next[key]) ? last : next;
      });
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watcher = new ResizeObserver(measure);
    watcher.observe(current);
    return () => watcher.disconnect();
  }, [count, measured]);
  const columns = width > 0 ? listColumns(count, width) : null;
  const all = Math.ceil(count / (columns ?? 1));
  const least = sized ? 1 : Math.min(all, Math.ceil((usual ?? count) / (columns ?? 1)));
  const lines = measured ? linesFor(height, row, least, all) : all;
  return (
    <ul
      {...rest}
      ref={area}
      data-fill="true"
      data-measured={measured || undefined}
      style={{
        "--sp-lines": all,
        // Taller rows have bigger pictures, but the words beside them need most of the width.
        ...(columns && {
          "--sp-columns": columns,
          "--sp-tallest": `${Math.round(Math.min(160, Math.max(84, (0.28 * width) / columns)))}px`,
        }),
        ...(measured && row > 0 && { minHeight: least * row }),
      }}
    >
      {measured ? Children.toArray(children).slice(0, lines * (columns ?? 1)) : children}
    </ul>
  );
}
