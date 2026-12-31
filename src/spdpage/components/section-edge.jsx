import { useEffect, useRef } from "react";

import { partsNear, sectionsOf, wantedParts } from "../columns";
import useText from "../text";
import { zoomOf } from "../zoom";

export const LOWEST = 120;
export const HIGHEST = 4000;
const STEP = 20; // px for one press of an arrow
const clampHeight = (value) => Math.round(Math.min(HIGHEST, Math.max(LOWEST, value)));

// The edge of a section that changes its size: the lower one when sections stand one under another, the right one side
// by side. While it is dragged only the page changes; `onSize` gets the size when the edge is let go, or null for the
// automatic one. `onStart` comes first, so that the tiles begin to fit the height.
export default function SectionEdge({ side, name, onStart, onSize }) {
  const text = useText();
  const edge = useRef(null);
  const stop = useRef(null);
  const saving = useRef(null);
  useEffect(
    () => () => {
      stop.current?.();
      clearTimeout(saving.current);
    },
    [],
  );

  const sizeOf = (section) => {
    if (!side) return clampHeight(section.getBoundingClientRect().height / zoomOf(section));
    const list = sectionsOf(section.parentElement);
    return partsNear(
      wantedParts(list),
      list.indexOf(section),
      section.getBoundingClientRect().width / zoomOf(section),
      section.parentElement.clientWidth,
    );
  };
  const show = (section, value) => {
    if (side) {
      section.dataset.width = value;
      section.parentElement.dispatchEvent(new Event("sp-fit"));
    } else section.style.minHeight = `${value}px`;
  };

  const down = (event) => {
    if (event.button !== 0 || !event.isPrimary || stop.current) return;
    event.preventDefault();
    event.stopPropagation();
    edge.current.focus({ preventScroll: true });
    const section = edge.current.closest(".sp-section");
    const scroller = section.closest("#inner_wrapper") ?? document.scrollingElement;
    const zoom = zoomOf(section);
    const box = section.getBoundingClientRect();
    const from = { x: event.clientX, y: event.clientY, scroll: scroller.scrollTop };
    const at = { x: event.clientX, y: event.clientY };
    let value = null;
    const update = () => {
      if (value === null && Math.hypot(at.x - from.x, at.y - from.y) < 4) return;
      if (value === null && !side) onStart(clampHeight(box.height / zoom));
      if (side) {
        const list = sectionsOf(section.parentElement);
        const target = (box.width + at.x - from.x) / zoom;
        value = partsNear(wantedParts(list), list.indexOf(section), target, section.parentElement.clientWidth);
      } else value = clampHeight((box.height + at.y - from.y + scroller.scrollTop - from.scroll) / zoom);
      show(section, value);
    };
    const move = (next) => {
      if (!next.isPrimary) return;
      Object.assign(at, { x: next.clientX, y: next.clientY });
      update();
    };
    // Near the edge of the window the page goes on by itself.
    const roll = setInterval(() => {
      if (side || value === null) return;
      const speed = at.y < 60 ? at.y - 60 : Math.max(0, at.y - (window.innerHeight - 60));
      if (!speed) return;
      scroller.scrollTop += speed / 3;
      update();
    }, 16);
    const end = (last) => {
      stop.current();
      if (value === null) return;
      if (last?.type === "pointerup") onSize(value);
      else onSize(undefined);
    };
    const escape = (key) => {
      if (key.key !== "Escape") return;
      key.stopPropagation();
      end();
    };
    stop.current = () => {
      clearInterval(roll);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("keydown", escape, true);
      delete document.documentElement.dataset.spSizing;
      stop.current = null;
    };
    document.documentElement.dataset.spSizing = side ? "side" : "down";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("keydown", escape, true);
  };

  const key = (event) => {
    const by = (side ? { ArrowRight: 1, ArrowLeft: -1 } : { ArrowDown: STEP, ArrowUp: -STEP })[event.key];
    const reset = ["Delete", "Backspace"].includes(event.key);
    if (!by && !reset) return;
    event.preventDefault();
    clearTimeout(saving.current);
    if (reset) {
      onSize(null);
      return;
    }
    const section = edge.current.closest(".sp-section");
    const now = side
      ? Number(section.dataset.width) || sizeOf(section)
      : parseFloat(section.style.minHeight) || sizeOf(section);
    const value = side ? Math.max(1, Math.min(60, now + by)) : clampHeight(now + by);
    if (!side) onStart(value);
    show(section, value);
    // Several presses are one change.
    saving.current = setTimeout(() => onSize(value), 700);
  };

  const label = text(side ? "sizeSide" : "sizeDown");
  return (
    <button
      type="button"
      className="sp-edge"
      data-side={side}
      ref={edge}
      title={label}
      aria-label={`${name}: ${label}`}
      onPointerDown={down}
      onDoubleClick={() => onSize(null)}
      onKeyDown={key}
    />
  );
}
