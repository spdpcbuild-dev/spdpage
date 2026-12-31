import { useLayoutEffect, useRef } from "react";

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
// Called again with an event "sp-fit", for example while a section is being stretched.
export default function useColumns(on) {
  const area = useRef(null);
  useLayoutEffect(() => {
    const { current } = area;
    if (!on || !current || typeof ResizeObserver === "undefined") return undefined;
    const children = [...current.children];
    const sections = sectionsOf(current);
    current.style.gridAutoRows = "1px";
    const fit = () => {
      if (current.clientWidth > 0) {
        const { tracks, parts } = partsFor(wantedParts(sections), current.clientWidth);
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
    };
    fit();
    const watcher = new ResizeObserver(fit);
    [current, ...children].forEach((element) => watcher.observe(element));
    current.addEventListener("sp-fit", fit);
    return () => {
      watcher.disconnect();
      current.removeEventListener("sp-fit", fit);
      current.style.gridAutoRows = "";
      current.style.gridTemplateColumns = "";
      children.forEach((child) => {
        child.style.gridRowEnd = "";
        if (isSection(child)) child.style.gridColumnEnd = "";
      });
    };
  });
  return area;
}
