import { useLayoutEffect, useRef } from "react";

import { useAppearance } from "./context";

const GAP = 6;

// How many equal columns: as few lines as the widest number allows, and lines as full as they can be.
export function columnsFor(count, needed, width) {
  const most = Math.max(4, Math.floor(width / 110));
  for (let lines = Math.ceil(count / most); lines < count; lines += 1) {
    const columns = Math.ceil(count / lines);
    if (columns * needed + (columns - 1) * GAP <= width) return columns;
  }
  return 1;
}

// The numbers of the last line take all of it: the places that are left go to the last ones.
function withoutHoles(spans, columns) {
  const rest = spans.reduce((sum, span) => sum + span, 0) % columns;
  if (!rest) return spans;
  const line = spans.some((span) => span > 1) ? 1 : rest;
  const free = columns - rest;
  return spans.map((span, place) => {
    const at = place - (spans.length - line);
    if (at < 0) return span;
    return Math.min(columns, span + Math.floor(free / line) + (at >= line - (free % line) ? 1 : 0));
  });
}

// Two columns or more for the few long ones, so that a single address does not make all the others wide.
export function placesFor(widths, width, { four = false } = {}) {
  const sorted = [...widths].sort((a, b) => a - b);
  const most = sorted.at(-1);
  const middle = sorted[Math.floor((sorted.length - 1) * 0.7)];
  // Small differences keep the columns equal; only a much longer value stands out.
  const usual = widths.length > 4 && most > middle * 1.4 ? middle : most;
  const columns = columnsFor(widths.length, usual, width);
  // As wide as the four numbers of a tile that stands beside, though the last line then has wider ones.
  if (four && widths.length > 4 && columns < 4 && 4 * most + 3 * GAP <= width)
    return {
      columns: 4,
      spans: withoutHoles(
        widths.map(() => 1),
        4,
      ),
    };
  const one = (width - (columns - 1) * GAP) / columns;
  const spans = widths.map((needed) => Math.min(columns, Math.ceil((needed + GAP) / (one + GAP) - 0.001)));
  return { columns, spans: withoutHoles(spans, columns) };
}

// The numbers of all tiles stand in equal columns. Without this, as in the classic look, they stay in a plain row.
export default function useGrid(options) {
  const { active } = useAppearance();
  const area = useRef(null);

  useLayoutEffect(() => {
    const { current } = area;
    if (!active || !current) return undefined;
    let room = 1; // how many times wider the boxes are than their words
    // In a section with a height of its own the numbers grow with their boxes.
    const grow = () => {
      if (!current.closest("[data-sized]")) {
        current.style.removeProperty("--sp-grown");
        return;
      }
      const high = current.firstElementChild?.offsetHeight ?? 0;
      current.style.setProperty("--sp-grown", Math.max(1, Math.min(1.8, high / 62, room)).toFixed(2));
    };
    const fit = () => {
      const blocks = [...current.children];
      if (!blocks.length || !blocks.every((block) => block.classList.contains("service-block"))) return;
      const { style } = current;
      style.setProperty("--sp-grown", 1); // the columns do not depend on how big the numbers are now
      style.display = "grid";
      style.gridTemplateColumns = `repeat(${blocks.length}, min-content)`;
      blocks.forEach((block) => (block.style.gridColumn = ""));
      const widths = blocks.map((block) => block.offsetWidth);
      const { columns, spans } = placesFor(widths, current.clientWidth - GAP, options);
      style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
      blocks.forEach((block, place) => (block.style.gridColumn = spans[place] > 1 ? `span ${spans[place]}` : ""));
      room = Math.min(...blocks.map((block, place) => block.offsetWidth / Math.max(1, widths[place])));
    };
    fit();
    if (typeof ResizeObserver === "undefined") return undefined;
    let last = current.clientWidth;
    grow();
    const watcher = new ResizeObserver(() => {
      grow();
      if (current.clientWidth === last) return;
      last = current.clientWidth;
      fit();
    });
    watcher.observe(current);
    return () => watcher.disconnect();
  });

  return area;
}
