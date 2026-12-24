import { useEffect, useRef } from "react";

import { zoomOf } from "../zoom";

const HOLD = 320; // ms a finger rests before it drags; a shorter touch taps or scrolls
const START = 6; // px a mouse moves before it drags

const tileOf = (element) => element?.closest?.(".service");
const sectionOf = (element) => element?.closest?.(".sp-section[data-group]");

// Where a tile would land: beside the tile under the pointer, or at the end of the section under it.
function tileTarget(x, y, source) {
  const under = document.elementFromPoint(x, y);
  const tile = tileOf(under);
  if (tile && tile !== source) {
    const box = tile.getBoundingClientRect();
    const alone = box.width > tile.parentElement.getBoundingClientRect().width * 0.7;
    const after = alone ? y > box.top + box.height / 2 : x > box.left + box.width / 2;
    return { tile, after, alone, group: tile.closest("[data-list]")?.dataset.list };
  }
  if (tile) return null;
  const section = sectionOf(under);
  return section ? { section, group: section.dataset.group } : null;
}

function sectionTarget(x, y, source) {
  const section = sectionOf(document.elementFromPoint(x, y));
  if (!section || section === source) return null;
  const box = section.getBoundingClientRect();
  const alone = box.width > section.parentElement.getBoundingClientRect().width * 0.7;
  return { section, after: alone ? y > box.top + box.height / 2 : x > box.left + box.width / 2, alone };
}

const tilesAndSections = {
  pick(target) {
    const heading = target.closest(".sp-section > h2");
    const tile = tileOf(target);
    if (tile) return tile.closest("[data-list]") && { kind: "tile", source: tile };
    return heading && { kind: "section", source: sectionOf(heading) };
  },
  find: (kind, x, y, source) => (kind === "tile" ? tileTarget(x, y, source) : sectionTarget(x, y, source)),
};

// Dragging with a mouse or a finger while the page is being edited. `finder` tells what can be dragged and where to;
// without it these are the tiles and the sections.
export default function useDrag(area, { active, finder = tilesAndSections, onDrop, onTile, onSection }) {
  const actions = useRef({ onDrop, onTile, onSection });
  useEffect(() => {
    actions.current = { onDrop, onTile, onSection };
  });

  useEffect(() => {
    const root = area.current;
    if (!active || !root) return undefined;
    let drag = null;
    let timer = null;

    const clearMarks = () =>
      root.querySelectorAll("[data-drop]").forEach((item) => {
        delete item.dataset.drop;
      });

    const finish = () => {
      clearTimeout(timer);
      clearMarks();
      if (drag?.ghost) drag.ghost.remove();
      if (drag?.source) delete drag.source.dataset.dragged;
      document.documentElement.classList.remove("sp-dragging");
      drag = null;
    };

    const begin = () => {
      const { source, x, y } = drag;
      const box = source.getBoundingClientRect();
      const ghost = source.cloneNode(true);
      const zoom = zoomOf(root);
      ghost.classList.add("sp-ghost");
      ghost.removeAttribute("id");
      Object.assign(ghost.style, { width: `${box.width / zoom}px`, height: `${Math.min(box.height / zoom, 160)}px` });
      root.append(ghost);
      Object.assign(drag, { ghost, zoom, on: true, shiftX: x - box.left, shiftY: Math.min(y - box.top, 40) });
      source.dataset.dragged = "true";
      document.documentElement.classList.add("sp-dragging");
      if (drag.touch) navigator.vibrate?.(15);
      show(x, y);
    };

    const scroller = root.closest("#inner_wrapper") ?? document.scrollingElement;
    const show = (x, y) => {
      Object.assign(drag, { x, y });
      drag.ghost.style.transform = `translate(${(x - drag.shiftX) / drag.zoom}px, ${(y - drag.shiftY) / drag.zoom}px)`;
      clearMarks();
      const target = finder.find(drag.kind, x, y, drag.source);
      drag.target = target;
      const marked = target?.mark ?? target?.tile ?? target?.section;
      if (marked)
        marked.dataset.drop =
          target.after === undefined
            ? "into"
            : `${target.after ? "after" : "before"}-${target.alone ? "row" : "column"}`;
    };

    // Near the top or bottom edge the page scrolls on by itself.
    const roll = setInterval(() => {
      if (!drag?.on) return;
      const edge = 70;
      const speed = drag.y < edge ? drag.y - edge : Math.max(0, drag.y - (window.innerHeight - edge));
      if (!speed) return;
      scroller.scrollTop += speed / 3;
      show(drag.x, drag.y);
    }, 16);

    const down = (event) => {
      if (event.button !== 0 || drag || !event.isPrimary) return;
      const picked = finder.pick(event.target);
      if (!picked?.source) return;
      const touch = event.pointerType !== "mouse";
      drag = { ...picked, x: event.clientX, y: event.clientY, touch, on: false };
      if (touch) timer = setTimeout(() => drag && begin(), HOLD);
    };

    const move = (event) => {
      if (!drag || !event.isPrimary) return;
      if (drag.on) {
        show(event.clientX, event.clientY);
        return;
      }
      const far = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
      if (drag.touch && far > 10) finish();
      else if (!drag.touch && far > START) begin();
    };

    const up = () => {
      if (!drag) return;
      const { on, kind, source, target } = drag;
      finish();
      if (!on) return;
      // The click that follows must not open the form.
      const swallow = (event) => {
        event.preventDefault();
        event.stopPropagation();
      };
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 50);
      if (!target) return;
      if (actions.current.onDrop) {
        actions.current.onDrop(source, target);
        return;
      }
      if (kind === "section") {
        actions.current.onSection(source.dataset.group, target.section.dataset.group, target.after);
        return;
      }
      actions.current.onTile(
        { group: source.closest("[data-list]").dataset.list, name: source.dataset.name },
        { group: target.group, name: target.tile?.dataset.name, after: target.after },
      );
    };

    const holdScroll = (event) => drag?.on && event.cancelable && event.preventDefault();
    const noMenu = (event) => drag?.touch && event.preventDefault();
    const noNative = (event) => event.preventDefault();
    const escape = (event) => {
      if (event.key !== "Escape" || !drag?.on) return;
      event.stopPropagation();
      finish();
    };

    root.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("keydown", escape, true);
    root.addEventListener("touchmove", holdScroll, { passive: false });
    root.addEventListener("contextmenu", noMenu);
    root.addEventListener("dragstart", noNative);
    return () => {
      finish();
      clearInterval(roll);
      root.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("keydown", escape, true);
      root.removeEventListener("touchmove", holdScroll);
      root.removeEventListener("contextmenu", noMenu);
      root.removeEventListener("dragstart", noNative);
    };
  }, [active, area, finder]);
}
