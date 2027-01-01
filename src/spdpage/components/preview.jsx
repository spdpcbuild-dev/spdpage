// The whole tile in a window of its own width: opened by a click or by pointing at the tile, as chosen in the settings.
import ResolvedIcon from "components/resolvedicon";
import Widget from "components/services/widget";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MdClose, MdOpenInNew, MdUnfoldMore } from "react-icons/md";

import useBack from "../back";
import useClock from "../clock";
import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import { FullContext } from "../extended/full";
import { hasExtended, hasLists, isExtended } from "../extended/kinds";
import { lasted, spanOf } from "../spans";
import useText from "../text";
import { useTileDetails } from "../uptime";
import { zoomOf } from "../zoom";

import { share, Squares } from "./uptime";

const GAP = 16;
const LEAST = 300;
const WAIT = 500; // so that nothing opens while the pointer only passes over the tiles
const LEAVE = 300;
const controls = "a, button, input, select, textarea, label, summary, video, iframe, [role='slider']";
export const PREVIEW = "spdpage-preview";
const canPreviewWidget = ({ type }) => hasExtended(type) || hasLists(type);

function Availability({ uptime }) {
  const text = useText();
  const rows = [
    ["uptimeNow", uptime.beats, share(uptime.day, text.language), false],
    ["uptimeDay", uptime.hours, share(uptime.day, text.language), true],
    ["uptimeWeek", uptime.days, share(uptime.week, text.language), true],
  ];
  return (
    <section>
      <h4>{text("availability")}</h4>
      {rows.map(([key, items, value, wide]) => (
        <div key={key} className="sp-preview-row">
          <span>{text(key)}</span>
          <Squares items={items} wide={wide} label={`${text(key)}: ${value}`} />
          <b>{key === "uptimeNow" ? "" : value}</b>
        </div>
      ))}
    </section>
  );
}

function Newer({ update }) {
  const text = useText();
  return (
    <section>
      <h4>
        {text("newerVersion")}
        {update.to && ` ${update.to}`}
      </h4>
      {update.from && (
        <p>
          {text("versionNow")}: {update.from}
        </p>
      )}
      {update.open && (
        <a href={update.open} target="_blank" rel="noreferrer">
          {text("openDozzle")}
          <MdOpenInNew aria-hidden="true" />
        </a>
      )}
      {update.link && (
        <a href={update.link} target="_blank" rel="noreferrer">
          {text("whatsNew")}
          <MdOpenInNew aria-hidden="true" />
        </a>
      )}
    </section>
  );
}

function Breaks({ breaks }) {
  const text = useText();
  const hours = useClock();
  return (
    <section>
      <h4>{text("uptimeBreaks")}</h4>
      <ul className="sp-preview-breaks">
        {breaks.map(([from, to]) => (
          <li key={from}>
            <span>{spanOf(from, to, text.language, hours)}</span>
            <span>
              {text("newsBreak")} {lasted((to - from) / 60_000)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Preview({ service, groupName, tile, byPointer, target, onClose }) {
  const text = useText();
  const frame = useRef(null);
  const [place, setPlace] = useState(null);
  const { uptime, update } = useTileDetails(groupName, service.name);
  const last = uptime?.beats.at(-1);

  useLayoutEffect(() => {
    const fit = () => {
      if (!frame.current || !tile.current) return;
      const zoom = zoomOf(frame.current);
      const from = tile.current.getBoundingClientRect();
      const width = Math.min(Math.max(from.width, LEAST), window.innerWidth - 2 * GAP);
      const left = Math.max(GAP, Math.min(from.left, window.innerWidth - GAP - width));
      const height = Math.min(frame.current.scrollHeight * zoom + 2, window.innerHeight - 2 * GAP);
      const top = Math.max(GAP, Math.min(from.top, window.innerHeight - GAP - height));
      const next = [left, top, width, window.innerHeight - 2 * GAP].map((value) => Math.round(value / zoom));
      setPlace((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    fit();
    const watcher = new ResizeObserver(fit);
    [...frame.current.children, ...frame.current.lastChild.children].forEach((part) => watcher.observe(part));
    window.addEventListener("resize", fit);
    return () => {
      watcher.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [tile, uptime, update]);

  useEffect(() => {
    const window_ = frame.current;
    const from = document.activeElement;
    if (!byPointer) window_.focus({ preventScroll: true });
    let timer = null;
    const within = (node) => window_.contains(node) || (byPointer && tile.current?.contains(node));
    const outside = (event) => !within(event.target) && onClose();
    const escape = (event) => {
      if (event.key === "Escape") onClose();
    };
    const move = (event) => {
      if (within(event.target)) {
        clearTimeout(timer);
        timer = null;
      } else timer ??= setTimeout(onClose, LEAVE);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    if (byPointer) document.addEventListener("pointermove", move);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointermove", move);
      if (!byPointer && from instanceof HTMLElement) from.focus({ preventScroll: true });
    };
  }, [byPointer, onClose, tile]);

  const [left, top, width, height] = place ?? [0, 0, LEAST, 0];
  const hasLink = service.href && service.href !== "#";
  return createPortal(
    <div
      className="sp-preview service"
      role="dialog"
      aria-label={service.name}
      tabIndex={-1}
      ref={frame}
      style={{ left, top, width, maxHeight: height || undefined, visibility: place ? undefined : "hidden" }}
    >
      <header>
        {service.icon && <ResolvedIcon icon={service.icon} width={34} height={34} />}
        <div>
          {hasLink ? (
            <a href={service.href} target={service.target ?? target ?? "_blank"} rel="noreferrer">
              {service.name}
            </a>
          ) : (
            <b>{service.name}</b>
          )}
          <small>
            {last
              ? [text(`uptime_${["down", "up", "retry", "unknown"][last[1]]}`), last[2] !== null && `${last[2]} ms`]
                  .filter(Boolean)
                  .join(" · ")
              : service.description}
          </small>
        </div>
        <button type="button" className="sp-button sp-square" aria-label={text("close")} onClick={onClose}>
          <MdClose aria-hidden="true" />
        </button>
      </header>
      <div className="sp-preview-body">
        {uptime && <Availability uptime={uptime} />}
        <FullContext.Provider value={true}>
          {service.widgets.filter(canPreviewWidget).map((widget) => (
            <Widget
              key={widget.index}
              service={service}
              widget={hasExtended(widget.type) ? { ...widget, extended: true } : widget}
            />
          ))}
        </FullContext.Provider>
        {update && <Newer update={update} />}
        {uptime?.breaks.length > 0 && <Breaks breaks={uptime.breaks} />}
      </div>
    </div>,
    document.querySelector("#page_wrapper") ?? document.body,
  );
}

// Everything a tile needs: what to put on its card and the window itself.
export function usePreview({ service, groupName, on, target }) {
  const text = useText();
  const { active, appearance } = useAppearance();
  const { editing } = useEditor();
  const [open, setOpen] = useState(null); // "click" or "hover"
  const card = useRef(null);
  const timer = useRef(null);
  // The preview is optional; the editor’s explicit standard/extended choice remains independent.
  const detailed = service.widgets?.filter(canPreviewWidget) ?? [];
  const basic = on && active && detailed.length > 0 && appearance.preview !== "off";
  const expanded = detailed.some(isExtended);
  const mode = basic && !editing && !expanded ? appearance.preview : "off";
  const close = useCallback(() => setOpen(null), []);
  useBack(open === "click" && mode !== "off" ? 1 : 0, close);

  useEffect(() => () => clearTimeout(timer.current), []);
  // Reset the local preview state if the tile no longer supports a preview.
  if (mode === "off" && open !== null) setOpen(null);
  useEffect(() => {
    if (mode === "off") clearTimeout(timer.current);
  }, [mode]);
  // The notifications lead here for what is new in an application.
  useEffect(() => {
    if (mode === "off") return undefined;
    const show = ({ detail }) => detail.group === groupName && detail.name === service.name && setOpen("click");
    window.addEventListener(PREVIEW, show);
    return () => window.removeEventListener(PREVIEW, show);
  }, [mode, groupName, service.name]);

  if (mode === "off") return { card: { ref: card }, short: false, basic, parts: null };
  return {
    short: true,
    basic,
    card: {
      ref: card,
      onClick: (event) => {
        // A window opened from here is a part of it for React, though not of the page.
        if (!card.current.contains(event.target) || event.target.closest(controls)) return;
        if (window.getSelection()?.toString()) return;
        clearTimeout(timer.current);
        setOpen("click");
      },
      ...(mode === "hover" && {
        onPointerEnter: ({ pointerType }) => {
          if (pointerType !== "mouse") return;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            if (!document.querySelector(".sp-preview, .sp-panel, .sp-pop")) setOpen("hover");
          }, WAIT);
        },
        onPointerLeave: () => clearTimeout(timer.current),
      }),
    },
    parts: (
      <>
        <button
          type="button"
          className="sp-preview-open"
          aria-label={`${text("preview")}: ${service.name}`}
          onClick={() => setOpen("click")}
        >
          <MdUnfoldMore aria-hidden="true" />
        </button>
        {open && (
          <Preview
            service={service}
            groupName={groupName}
            tile={card}
            byPointer={open === "hover"}
            target={target}
            onClose={close}
          />
        )}
      </>
    ),
  };
}
