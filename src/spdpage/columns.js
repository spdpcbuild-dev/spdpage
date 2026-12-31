import { useCallback, useLayoutEffect, useRef, useState } from "react";

const GAP = 14;
const COLUMN = 330; // the least width of a usual section
const LEAST = 250; // no section is made narrower than this
export const PARTS = 3; // a column has so many parts, so that widths can be chosen more finely

const widthOf = (parts, tracks, width) => {
  const track = (width - (tracks - 1) * GAP) / tracks;
  return parts * track + (parts - 1) * GAP;
};

// How many parts there are, and how many of them each section takes. Few sections share the whole width.
export function partsFor(wanted, width) {
  const most = PARTS * Math.max(1, Math.floor((width + GAP) / (COLUMN + GAP)));
  let least = 1;
  while (least < PARTS && widthOf(least, most, width) < LEAST) least += 1;
  const parts = wanted.map((own) => Math.min(most, Math.max(least, own || PARTS)));
  const tracks = Math.max(
    1,
    Math.min(
      most,
      parts.reduce((sum, own) => sum + own, 0),
    ),
  );
  return { most, least, tracks, parts: parts.map((own) => Math.min(own, tracks)) };
}

// The number of parts that brings a section nearest to a width.
export function partsNear(wanted, place, target, width) {
  const { most, least } = partsFor(wanted, width);
  let best = null;
  for (let own = least; own <= most; own += 1) {
    const { tracks, parts } = partsFor(
      wanted.map((other, index) => (index === place ? own : other)),
      width,
    );
    const off = Math.abs(widthOf(parts[place], tracks, width) - target);
    if (!best || off < best.off - 0.5) best = { off, own };
  }
  return best.own;
}

const isSection = (element) => element.classList.contains("sp-section");
// A calendar needs two columns when the screen has them.
export const wantedParts = (sections) =>
  sections.map(
    (section) =>
      Number(section.dataset.width) ||
      (window.innerWidth >= 1100 && section.querySelector(".sp-calendar") ? 2 * PARTS : PARTS),
  );
export const sectionsOf = (area) => [...area.children].filter(isSection);

// Sections side by side fill the free places from the top, so that a short one leaves no hole under it.
// Keep the row spans while the data refreshes; a transient one-pixel grid can move the page's scroll position.
export default function useColumns(on) {
  const area = useRef(null);
  // A ref owns the mutable DOM node; state only tracks attachment changes.
  const [attached, setAttached] = useState(null);
  const setArea = useCallback((element) => {
    area.current = element;
    setAttached(element);
  }, []);
  useLayoutEffect(() => {
    const { current } = area;
    if (!on || !attached || !current || typeof ResizeObserver === "undefined") return undefined;
    let observed = new Set();
    let frame = null;
    const fit = () => {
      const children = [...current.children];
      const sections = sectionsOf(current);
      const next = new Set(children);
      observed.forEach((child) => {
        if (!next.has(child)) watcher.unobserve(child);
      });
      next.forEach((child) => {
        if (!observed.has(child)) watcher.observe(child);
      });
      observed = next;
      const width = current.clientWidth;
      if (width > 0) {
        const { tracks, parts } = partsFor(wantedParts(sections), width);
        const columns = `repeat(${tracks}, minmax(0, 1fr))`;
        if (current.style.gridTemplateColumns !== columns) current.style.gridTemplateColumns = columns;
        sections.forEach((section, place) => {
          const column = `span ${parts[place]}`;
          if (section.style.gridColumnEnd !== column) section.style.gridColumnEnd = column;
        });
      }
      const heights = children.map((child) => child.offsetHeight);
      children.forEach((child, place) => {
        const rows = `span ${heights[place] + GAP}`;
        if (child.style.gridRowEnd !== rows) child.style.gridRowEnd = rows;
      });
      // Only switch to one-pixel tracks after the real spans are in place.
      if (current.style.gridAutoRows !== "1px") current.style.gridAutoRows = "1px";
    };
    const schedule = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        fit();
      });
    };
    const watcher = new ResizeObserver(schedule);
    watcher.observe(current);
    fit();
    const changes = typeof MutationObserver !== "undefined"
      ? new MutationObserver((records) => {
          // A new/removed section or calendar changes the column allocation.
          // Ordinary nested text/data changes are covered by the resize observer.
          if (records.some(({ target, type, addedNodes, removedNodes }) =>
            target === current ||
            (type === "attributes" && target.parentElement === current) ||
            [...addedNodes, ...removedNodes].some((node) =>
              node.nodeType === 1 && (node.matches(".sp-calendar") || node.querySelector(".sp-calendar")),
            ),
          )) fit();
        })
      : null;
    changes?.observe(current, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-width"] });
    current.addEventListener("sp-fit", fit);
    return () => {
      watcher.disconnect();
      changes?.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
      current.removeEventListener("sp-fit", fit);
      current.style.gridAutoRows = "";
      current.style.gridTemplateColumns = "";
      [...current.children].forEach((child) => {
        child.style.gridRowEnd = "";
        if (isSection(child)) child.style.gridColumnEnd = "";
      });
    };
  }, [on, attached]);
  return setArea;
}
