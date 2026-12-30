import { useLayoutEffect, useRef } from "react";

const GAP = 14;

// Sections side by side fill the free places from the top, so that a short one leaves no hole under it.
export default function useColumns(on) {
  const area = useRef(null);
  useLayoutEffect(() => {
    const { current } = area;
    if (!on || !current || typeof ResizeObserver === "undefined") return undefined;
    const sections = [...current.children];
    current.style.gridAutoRows = "1px";
    const fit = () => {
      const heights = sections.map((section) => section.offsetHeight);
      sections.forEach((section, place) => {
        const rows = `span ${heights[place] + GAP}`;
        if (section.style.gridRowEnd !== rows) section.style.gridRowEnd = rows;
      });
    };
    fit();
    const watcher = new ResizeObserver(fit);
    sections.forEach((section) => watcher.observe(section));
    return () => {
      watcher.disconnect();
      current.style.gridAutoRows = "";
      sections.forEach((section) => (section.style.gridRowEnd = ""));
    };
  });
  return area;
}
