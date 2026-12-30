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

// Two columns or more for the few long ones, so that a single address does not make all the others wide.
export function placesFor(widths, width) {
  const sorted = [...widths].sort((a, b) => a - b);
  const most = sorted.at(-1);
  const middle = sorted[Math.floor((sorted.length - 1) * 0.7)];
  // Small differences keep the columns equal; only a much longer value stands out.
  const usual = widths.length > 4 && most > middle * 1.4 ? middle : most;
  const columns = columnsFor(widths.length, usual, width);
  const one = (width - (columns - 1) * GAP) / columns;
  const spans = widths.map((needed) => Math.min(columns, Math.ceil((needed + GAP) / (one + GAP) - 0.001)));
  const rest = spans.reduce((sum, span) => sum + span, 0) % columns;
  // A single number in the last line takes all of it.
  if (rest === 1 && columns > 1 && spans.at(-1) === 1) spans[spans.length - 1] = columns;
  return { columns, spans };
}

// The numbers of all tiles stand in equal columns. Without this, as in the classic look, they stay in a plain row.
export default function useGrid() {
  const { active } = useAppearance();
  const area = useRef(null);

  useLayoutEffect(() => {
    const { current } = area;
    if (!active || !current) return undefined;
    const fit = () => {
      const blocks = [...current.children];
      if (!blocks.length || !blocks.every((block) => block.classList.contains("service-block"))) return;
      const { style } = current;
      style.display = "grid";
      style.gridTemplateColumns = `repeat(${blocks.length}, min-content)`;
      blocks.forEach((block) => (block.style.gridColumn = ""));
      const widths = blocks.map((block) => block.offsetWidth);
      const { columns, spans } = placesFor(widths, current.clientWidth - GAP);
      style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
      blocks.forEach((block, place) => (block.style.gridColumn = spans[place] > 1 ? `span ${spans[place]}` : ""));
    };
    fit();
    if (typeof ResizeObserver === "undefined") return undefined;
    let last = current.clientWidth;
    const watcher = new ResizeObserver(() => {
      if (current.clientWidth === last) return;
      last = current.clientWidth;
      fit();
    });
    watcher.observe(current);
    return () => watcher.disconnect();
  });

  return area;
}
