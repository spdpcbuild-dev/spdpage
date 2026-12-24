import Widget from "components/widgets/widget";
import { useRef } from "react";
import { MdSearch } from "react-icons/md";

import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import { rightByDefault, sideOf, sides } from "../header-sides";
import useText from "../text";

import useDrag from "./drag";

const widgetOf = (element) => element?.closest?.("[data-widget]");

const finder = {
  pick(target) {
    const source = widgetOf(target);
    return source && { kind: "widget", source };
  },
  find(_kind, x, y, source) {
    const under = document.elementFromPoint(x, y);
    const widget = widgetOf(under);
    if (widget === source) return null;
    if (widget) {
      const box = widget.getBoundingClientRect();
      return { mark: widget, after: x > box.left + box.width / 2, alone: false };
    }
    const place = under?.closest?.("[data-side]");
    return place ? { mark: place } : null;
  },
};

// The widgets of the row under the page name, in their three places.
export default function HeaderRow({ widgets, headerStyle, cardBlur, onSearch }) {
  const text = useText();
  const { appearance } = useAppearance();
  const { editing, busy, moveHeader, openHeader } = useEditor();
  const area = useRef(null);
  useDrag(area, {
    active: editing && !busy,
    finder,
    onDrop: (source, { mark, after }) => {
      const beside = mark.dataset.widget;
      moveHeader(Number(source.dataset.widget), {
        side: (beside ? mark.closest("[data-side]") : mark).dataset.side,
        beside: beside === undefined ? null : Number(beside),
        after,
      });
    },
  });

  // While editing, a tap opens the form in place of the link.
  const intercept = (event) => {
    const widget = widgetOf(event.target);
    if (!editing || !widget) return;
    event.preventDefault();
    event.stopPropagation();
    openHeader(Number(widget.dataset.widget));
  };

  return (
    <div id="widgets-wrap" className="sp-row-places" data-editing={editing} ref={area} onClickCapture={intercept}>
      {sides.map((side) => {
        const own = (widgets ?? []).filter(
          ({ type, options }) => sideOf(type, options?.side, appearance.headerRow) === side,
        );
        if (!own.length && !editing) return null;
        return (
          <div key={side} className="sp-side" data-side={side}>
            {own.map((widget) => (
              <div
                key={`${widget.type}-${widget.options?.index}`}
                className="sp-header-widget"
                data-widget={widget.options?.index}
                data-type={widget.type}
              >
                {widget.type === "search" && appearance.searchSize === "icon" && onSearch ? (
                  <button type="button" className="sp-button sp-square" aria-label={text("search")} onClick={onSearch}>
                    <MdSearch />
                  </button>
                ) : (
                  <Widget
                    widget={widget}
                    style={{ header: headerStyle, isRightAligned: rightByDefault.includes(widget.type), cardBlur }}
                  />
                )}
              </div>
            ))}
            {!own.length && <p className="sp-hint">{text(`side_${side}`)}</p>}
          </div>
        );
      })}
    </div>
  );
}
