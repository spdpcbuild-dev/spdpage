import { useEffect, useState } from "react";

import { zoomOf } from "../zoom";

// Size and place of the bookmarks menu, kept in this browser: every screen has its own.
const storageKey = "spdpage-menu-box";
const GAP = 8;
const LEAST = { width: 230, height: 140 };
const clamp = (value, low, high) => Math.round(Math.min(Math.max(value, low), Math.max(low, high)));

function read() {
  try {
    const { left, top, width, height } = JSON.parse(localStorage.getItem(storageKey)) ?? {};
    return Object.fromEntries(Object.entries({ left, top, width, height }).filter(([, value]) => value > 0));
  } catch {
    return {};
  }
}

function keep(box) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(box));
  } catch {
    // the size then lasts until the page is reloaded
  }
}

// "edge" says which sides follow the pointer: any of l, r, b; empty moves the whole window.
export default function useMenuBox(element, open) {
  const [box, setBox] = useState({}); // in pixels of the screen
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!open) return undefined;
    // A window saved on a larger screen must not end up outside this one.
    const fit = () => {
      const saved = read();
      const now = element.current?.getBoundingClientRect();
      setZoom(zoomOf(element.current));
      const width = saved.width && Math.min(saved.width, window.innerWidth - 2 * GAP);
      const height = saved.height && Math.min(saved.height, window.innerHeight - 2 * GAP);
      const size = { ...(width && { width }), ...(height && { height }) };
      if (!saved.left) return setBox(size);
      const [across, down] = [width ?? now?.width ?? 0, height ?? now?.height ?? 0];
      return setBox({
        ...size,
        left: clamp(saved.left, GAP, window.innerWidth - across - GAP),
        top: clamp(saved.top ?? GAP, GAP, window.innerHeight - down - GAP),
      });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open, element]);

  const drag = (edge) => (event) => {
    if (event.button !== 0 || event.target.closest("button, a")) return;
    event.preventDefault();
    const from = { x: event.clientX, y: event.clientY };
    const start = element.current.getBoundingClientRect();
    let next = null;
    const move = ({ clientX, clientY }) => {
      const [x, y] = [clientX - from.x, clientY - from.y];
      if (!next && Math.hypot(x, y) < 4) return;
      const right = window.innerWidth - GAP;
      const bottom = window.innerHeight - GAP;
      const now = { ...read() };
      if (!edge) {
        now.left = clamp(start.left + x, GAP, right - start.width);
        now.top = clamp(start.top + y, GAP, bottom - start.height);
      }
      if (edge.includes("r")) now.width = clamp(start.width + x, LEAST.width, right - start.left);
      if (edge.includes("l")) {
        now.width = clamp(start.width - x, LEAST.width, start.right - GAP);
        if (now.left) now.left = Math.round(start.right - now.width);
      }
      if (edge.includes("b")) now.height = clamp(start.height + y, LEAST.height, bottom - start.top);
      next = now;
      setBox(now);
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (next) keep(next);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const px = (value) => (value ? `${value / zoom}px` : undefined);
  return {
    drag,
    placed: Boolean(box.left),
    style: {
      "--sp-menu-w": px(box.width),
      "--sp-menu-h": px(box.height),
      "--sp-menu-x": px(box.left),
      "--sp-menu-y": px(box.top),
    },
    reset: () => {
      keep({});
      setBox({});
    },
  };
}
