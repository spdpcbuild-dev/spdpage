import { useEffect, useState } from "react";

import { zoomOf } from "../zoom";

const SNAP = 24; // px from the edge of the screen
const GAP = 12;
const narrow = () => window.innerWidth <= 760; // there the panel covers the whole screen

const clamp = (value, low, high) => Math.round(Math.min(Math.max(value, low), Math.max(low, high)));

// The whole window stays on the screen.
const fit = (left, top, element) => {
  const { width, height } = element.getBoundingClientRect();
  return {
    left: clamp(left, GAP, window.innerWidth - width - GAP),
    top: clamp(top, GAP, window.innerHeight - height - GAP),
    zoom: zoomOf(element),
  };
};

// The panel opens at an edge of the screen. Dragged by its heading it becomes a window, and at the left or right
// edge it is docked again. The side it was docked at last is remembered.
export default function useMovePanel(panel, open, storageKey = "spdpage-editor-side") {
  const [side, setSide] = useState("right");
  const [place, setPlace] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSide(localStorage.getItem(storageKey) === "left" ? "left" : "right");
    } catch {
      // private mode: the right side
    }
    setPlace(null);
    const resize = () => setPlace((now) => now && panel.current && fit(now.left, now.top, panel.current));
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [open, panel, storageKey]);

  const dock = (next) => {
    setSide(next);
    setPlace(null);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // the side then lasts until the page is reloaded
    }
  };

  const start = (event) => {
    if (event.button !== 0 || narrow() || event.target.closest("button, input, a")) return;
    event.preventDefault();
    const from = { x: event.clientX, y: event.clientY };
    const box = panel.current.getBoundingClientRect();
    const grip = { x: (from.x - box.left) / box.width, y: from.y - box.top };
    const root = document.documentElement;
    let edge = null;
    let moving = false;
    const move = ({ clientX, clientY }) => {
      if (!moving && Math.hypot(clientX - from.x, clientY - from.y) < 5) return;
      moving = true;
      const element = panel.current;
      if (!element) return;
      const left = clientX - grip.x * element.getBoundingClientRect().width;
      edge = clientX < SNAP * 2 || left < -SNAP ? "left" : null;
      if (
        clientX > window.innerWidth - SNAP * 2 ||
        left + element.getBoundingClientRect().width > window.innerWidth + SNAP
      )
        edge = "right";
      if (edge) root.dataset.spSnap = edge;
      else delete root.dataset.spSnap;
      setPlace(fit(left, clientY - grip.y, element));
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      delete root.dataset.spSnap;
      if (moving && edge) dock(edge);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  return {
    look: {
      "data-side": place ? "none" : side,
      style: place
        ? { "--sp-left": `${place.left / place.zoom}px`, "--sp-top": `${place.top / place.zoom}px` }
        : undefined,
    },
    onPointerDown: start,
    floating: place !== null,
    dock: () => dock(side),
  };
}
