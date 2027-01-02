import { useEffect, useRef, useState } from "react";

import { zoomOf } from "../zoom";

const SNAP = 24;
const GAP = 12;
const narrow = () => window.innerWidth <= 760;
const clamp = (value, low, high) => Math.round(Math.min(Math.max(value, Math.min(low, high)), high));
const validBox = (box) =>
  box &&
  ["left", "top", "width", "height"].every((key) => Number.isFinite(box[key])) &&
  box.width > 0 &&
  box.height > 0;

function read(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return validBox(saved) ? { ...saved, floating: saved.floating === true } : null;
  } catch {
    return null;
  }
}

// Geometry is stored in screen pixels, independent of dashboard zoom. Keep it within the current viewport.
function fit(box, zoom, least, minHeight) {
  const width = clamp(box.width, least * zoom, window.innerWidth - 2 * GAP);
  const height = clamp(box.height, minHeight * zoom, window.innerHeight - 2 * GAP);
  return {
    width,
    height,
    left: clamp(box.left, GAP, window.innerWidth - width - GAP),
    top: clamp(box.top, GAP, window.innerHeight - height - GAP),
    zoom,
  };
}

// A panel has a remembered docking side and an independent floating window. Phones never use or change the window.
export default function useMovePanel(panel, open, storageKey = "spdpage-editor-side") {
  const [side, setSide] = useState("right");
  const [place, setPlace] = useState(null);
  const saved = useRef(null);
  const cancelGesture = useRef(null);
  const windowKey = `${storageKey}-window`;
  const settings = storageKey === "spdpage-settings-side";
  const editor = storageKey === "spdpage-editor-side";
  const notebook = storageKey === "spdpage-notebook";
  const proposals = storageKey === "spdpage-proposals";
  const floatingOnly = notebook || proposals;
  const least = settings || proposals ? 550 : 320;
  const minHeight = floatingOnly ? 340 : 200;

  useEffect(() => {
    if (!open) return undefined;
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSide(localStorage.getItem(storageKey) === "left" ? "left" : "right");
    } catch {
      // Private mode: keep the current side.
    }
    saved.current = read(windowKey) ?? saved.current;
    const restore = () => {
      const zoom = zoomOf(panel.current);
      const width = Math.min(960 * zoom, window.innerWidth * 0.88);
      const height = Math.min(730 * zoom, window.innerHeight * 0.85);
      const initial = floatingOnly
        ? { width, height, left: (window.innerWidth - width) / 2, top: (window.innerHeight - height) / 2 }
        : null;
      const box = saved.current?.floating ? saved.current : initial;
      setPlace(!narrow() && box ? fit(box, zoom, least, minHeight) : null);
    };
    restore();
    window.addEventListener("resize", restore);
    return () => {
      cancelGesture.current?.();
      window.removeEventListener("resize", restore);
    };
  }, [open, panel, storageKey, windowKey, least, minHeight, floatingOnly]);

  const keep = (box, floating) => {
    if (!validBox(box)) return;
    const { left, top, width, height } = box;
    saved.current = { left, top, width, height, floating };
    try {
      localStorage.setItem(windowKey, JSON.stringify(saved.current));
    } catch {
      // Keep geometry in memory while this panel is mounted.
    }
  };

  const dock = (next, box = place) => {
    if (narrow()) return;
    setSide(next);
    setPlace(null);
    keep(box ?? saved.current, false);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // The side then lasts until the page is reloaded.
    }
  };

  const start =
    (edge = "") =>
    (event) => {
      if (event.button !== 0 || narrow() || !panel.current || event.target.closest("button, input, a")) return;
      event.preventDefault();
      cancelGesture.current?.();
      const from = { x: event.clientX, y: event.clientY };
      const rect = panel.current.getBoundingClientRect();
      const zoom = zoomOf(panel.current);
      const box =
        place ??
        fit(
          {
            left: rect.left,
            top: rect.top,
            width: saved.current?.width ?? (settings ? 800 : 560) * zoom,
            height: saved.current?.height ?? Math.min((settings ? 760 : 820) * zoom, window.innerHeight * 0.84),
          },
          zoom,
          least,
          minHeight,
        );
      const grip = {
        x: (from.x - rect.left) / Math.max(1, rect.width),
        y: from.y - rect.top,
      };
      const root = document.documentElement;
      let snap = null;
      let next = null;
      const move = ({ clientX, clientY }) => {
        const dx = clientX - from.x;
        const dy = clientY - from.y;
        if (!next && Math.hypot(dx, dy) < 4) return;
        if (!panel.current || narrow()) return;
        if (edge) {
          const adjusted = { ...box };
          if (edge.includes("r"))
            adjusted.width = clamp(box.width + dx, least * zoom, window.innerWidth - GAP - box.left);
          if (edge.includes("l")) {
            adjusted.width = clamp(box.width - dx, least * zoom, box.left + box.width - GAP);
            adjusted.left = box.left + box.width - adjusted.width;
          }
          if (edge.includes("b"))
            adjusted.height = clamp(box.height + dy, minHeight * zoom, window.innerHeight - GAP - box.top);
          next = fit(adjusted, zoom, least, minHeight);
        } else {
          const left = clientX - grip.x * box.width;
          snap = clientX < SNAP * 2 || left < -SNAP ? "left" : null;
          if (clientX > window.innerWidth - SNAP * 2 || left + box.width > window.innerWidth + SNAP) snap = "right";
          if (floatingOnly) snap = null;
          if (snap) {
            root.dataset.spSnap = snap;
            if (editor) root.dataset.spSnapEditor = "true";
          } else {
            delete root.dataset.spSnap;
            delete root.dataset.spSnapEditor;
          }
          next = fit({ ...box, left, top: clientY - grip.y }, zoom, least, minHeight);
        }
        setPlace(next);
      };
      const clean = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
        delete root.dataset.spSnap;
        delete root.dataset.spSnapEditor;
        cancelGesture.current = null;
      };
      const end = (endEvent) => {
        clean();
        if (!next || narrow()) return;
        if (snap && endEvent.type === "pointerup") dock(snap, next);
        else keep(next, true);
      };
      cancelGesture.current = clean;
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    };

  const floating = place !== null;
  const px = (value) => `${value / place.zoom}px`;
  return {
    look: {
      "data-side": floating ? "none" : side,
      style: floating
        ? {
            "--sp-left": px(place.left),
            "--sp-top": px(place.top),
            "--sp-panel-w": px(place.width),
            "--sp-panel-h": px(place.height),
          }
        : undefined,
    },
    onPointerDown: start(),
    resize: start,
    floating,
    dock: () => dock(side),
  };
}
