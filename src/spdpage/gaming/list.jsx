// A list of a tile: its columns leave as few holes as they can, and its rows take the free height of the tile.
import { useLayoutEffect, useRef, useState } from "react";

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

export function List({ count, children, ...rest }) {
  const [area, width] = useWidth();
  const columns = width > 0 ? listColumns(count, width) : null;
  return (
    <ul
      {...rest}
      ref={area}
      data-fill="true"
      style={{
        "--sp-lines": Math.ceil(count / (columns ?? 1)),
        // Taller rows have bigger pictures, but the words beside them need most of the width.
        ...(columns && {
          "--sp-columns": columns,
          "--sp-tallest": `${Math.round(Math.min(160, Math.max(84, (0.28 * width) / columns)))}px`,
        }),
      }}
    >
      {children}
    </ul>
  );
}
