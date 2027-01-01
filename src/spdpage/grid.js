import { useCallback, useLayoutEffect, useRef, useState } from "react";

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
export function placesFor(widths, width, { four = false, grouped = "" } = {}) {
  // For these tiles keep the semantic rows, and give every value in each row equal width.
  // The shared grid uses the least common multiple of the row sizes (3+2 or 4+3).
  const fits = (row) => row.length * Math.max(...row) + (row.length - 1) * GAP <= width;
  if (grouped === "qbittorrent" && widths.length === 5) {
    if (fits(widths)) return { columns: 5, spans: [1, 1, 1, 1, 1] };
    if (fits(widths.slice(0, 3)) && fits(widths.slice(3))) return { columns: 6, spans: [2, 2, 2, 3, 3] };
  }
  if (grouped === "hbm" && widths.length === 7 && fits(widths.slice(0, 4)) && fits(widths.slice(4))) {
    return { columns: 12, spans: [3, 3, 3, 3, 4, 4, 4] };
  }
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

// Measure intrinsic widths without temporarily collapsing or expanding the visible dashboard.
function naturalWidths(current, blocks, width) {
  const probe = current.cloneNode(true);
  probe.removeAttribute("id");
  probe.querySelectorAll("[id]").forEach((item) => item.removeAttribute("id"));
  probe.setAttribute("aria-hidden", "true");
  probe.setAttribute("inert", "");
  Object.assign(probe.style, {
    position: "absolute",
    inset: "0 auto auto 0",
    width: `${width}px`,
    height: "auto",
    minHeight: "0",
    margin: "0",
    overflow: "hidden",
    visibility: "hidden",
    pointerEvents: "none",
    contain: "layout paint",
    display: "grid",
    gridTemplateColumns: `repeat(${blocks.length}, min-content)`,
  });
  probe.style.setProperty("--sp-grown", "1");
  [...probe.children].forEach((block) => (block.style.gridColumn = ""));
  current.parentElement.append(probe);
  try {
    return [...probe.children].map((block) => block.offsetWidth);
  } finally {
    probe.remove();
  }
}

// The numbers of all tiles stand in equal columns. Keep one observer per mounted container;
// polling the host or widget data must not dismantle its layout.
export default function useGrid(options) {
  const { active } = useAppearance();
  const area = useRef(null);
  // A ref owns the mutable DOM node; state only tracks attachment changes.
  const [attached, setAttached] = useState(null);
  const setArea = useCallback((element) => {
    area.current = element;
    setAttached(element);
  }, []);
  const four = Boolean(options?.four);
  const grouped = options?.grouped ?? "";

  useLayoutEffect(() => {
    const { current } = area;
    if (!active || !attached || !current) return undefined;
    let room = 1;
    let lastWidth = 0;
    let frame = null;
    let needsFit = false;
    const grow = () => {
      if (!current.closest("[data-sized]")) {
        if (current.style.getPropertyValue("--sp-grown")) current.style.removeProperty("--sp-grown");
        return;
      }
      const high = current.firstElementChild?.offsetHeight ?? 0;
      const grown = Math.max(1, Math.min(1.8, high / 62, room)).toFixed(2);
      if (current.style.getPropertyValue("--sp-grown") !== grown) current.style.setProperty("--sp-grown", grown);
    };
    const fit = () => {
      const blocks = [...current.children];
      const width = current.clientWidth;
      if (
        !width ||
        !current.parentElement ||
        !blocks.length ||
        !blocks.every((block) => block.classList.contains("service-block"))
      )
        return;
      lastWidth = width;
      const widths = naturalWidths(current, blocks, width);
      const { columns, spans } = placesFor(widths, width - GAP, { four, grouped });
      const template = `repeat(${columns}, minmax(0, 1fr))`;
      if (current.style.display !== "grid") current.style.display = "grid";
      if (current.style.gridTemplateColumns !== template) current.style.gridTemplateColumns = template;
      blocks.forEach((block, place) => {
        const column = spans[place] > 1 ? `span ${spans[place]}` : "";
        if (block.style.gridColumn !== column) block.style.gridColumn = column;
      });
      // How many lines there are decides how high the numbers may grow in a section with a height of its own.
      const lines = String(getComputedStyle(current).gridTemplateRows.split(" ").length);
      if (current.style.getPropertyValue("--sp-lines") !== lines) current.style.setProperty("--sp-lines", lines);
      room = Math.min(...blocks.map((block, place) => block.offsetWidth / Math.max(1, widths[place])));
      grow();
    };
    const schedule = (full = false) => {
      needsFit ||= full;
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const remeasure = needsFit || current.clientWidth !== lastWidth;
        needsFit = false;
        if (remeasure) fit();
        else grow();
      });
    };
    fit();
    const watcher = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => schedule()) : null;
    watcher?.observe(current);
    // Values, translations and visible fields may really change the required width.
    // Ignore style mutations from fit itself.
    const changes = typeof MutationObserver !== "undefined" ? new MutationObserver(() => schedule(true)) : null;
    changes?.observe(current, { childList: true, subtree: true, characterData: true });
    const section = current.closest(".sp-section");
    if (section) changes?.observe(section, { attributes: true, attributeFilter: ["data-sized"] });
    return () => {
      watcher?.disconnect();
      changes?.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
      current.style.display = "";
      current.style.gridTemplateColumns = "";
      current.style.removeProperty("--sp-grown");
      current.style.removeProperty("--sp-lines");
      [...current.children].forEach((block) => (block.style.gridColumn = ""));
    };
  }, [active, attached, four, grouped]);

  return setArea;
}
