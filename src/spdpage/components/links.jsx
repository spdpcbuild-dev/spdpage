import ResolvedIcon from "components/resolvedicon";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MdClose, MdLink } from "react-icons/md";

import useBack from "../back";
import { useAppearance } from "../context";
import { menuGroups } from "../menu-order";
import useText from "../text";
import { zoomOf } from "../zoom";

import { BookmarkEditSwitch, BookmarkTools, useBookmarkControls, useBookmarkEditing } from "./bookmark-controls";
import useMenuBox from "./menu-box";

function LinkItem({ bookmark, group, target, icons, editing }) {
  const controls = useBookmarkControls(bookmark, group.name);
  return (
    <div className="sp-bookmark-item">
      <a
        href={bookmark.href}
        target={bookmark.target ?? target ?? "_blank"}
        rel="noreferrer"
        title={icons ? bookmark.name : undefined}
        aria-label={icons ? bookmark.name : undefined}
        {...controls.handlers}
      >
        <span className="sp-link-icon">
          {bookmark.icon ? (
            <ResolvedIcon icon={bookmark.icon} width={icons ? 28 : 20} height={icons ? 28 : 20} />
          ) : (
            bookmark.abbr || (icons && bookmark.name.slice(0, 2))
          )}
        </span>
        {!icons && bookmark.name}
      </a>
      {controls.unlocked && <BookmarkTools bookmark={bookmark} editing={editing} controls={controls} />}
    </div>
  );
}

function Links({ group, target, icons, editing }) {
  return group.bookmarks.map((bookmark) => (
    <LinkItem
      key={`${bookmark.name}-${bookmark.href}`}
      group={group}
      bookmark={bookmark}
      target={target}
      icons={icons}
      editing={editing}
    />
  ));
}

// One open list at a time; a click elsewhere, Escape or following a link folds it.
export function useMenu(stays = false) {
  const [menu, setMenu] = useState(null);
  const area = useRef(null);
  useBack(menu === null ? 0 : 1, () => setMenu(null));
  useEffect(() => {
    if (menu === null) return undefined;
    const outside = (event) => {
      if (!stays && !area.current?.contains(event.target)) setMenu(null);
    };
    const escape = (event) => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu, stays]);
  // The click itself must finish first.
  const followed = (event) =>
    !stays && !event.defaultPrevented && event.target.closest("a") && setTimeout(() => setMenu(null));
  return { menu, setMenu, area, followed };
}

// All groups under one button: a list that unfolds, or a window that stays open and can be moved.
export function LinksMenu({ groups, layout, target, icons, from = "right", className = "" }) {
  const text = useText();
  const { appearance } = useAppearance();
  const isWindow = appearance?.menuOpens === "window";
  const { menu, setMenu, area, followed } = useMenu(isWindow);
  const frame = useRef(null);
  const open = menu !== null;
  const edit = useBookmarkEditing(open);
  const box = useMenuBox(frame, open);
  const sides = isWindow ? ["l", "r", "b", "lb", "rb"] : from === "right" ? ["l", "b", "lb"] : ["r", "b", "rb"];
  const list = open && (
    <nav
      className="sp-pop sp-pop-all"
      data-window={isWindow}
      data-placed={box.placed}
      style={box.style}
      aria-label={text("links_single")}
      ref={frame}
      onClick={followed}
    >
      {isWindow && (
        <div className="sp-pop-head" title={text("movePanel")} onPointerDown={box.drag("")}>
          <b>{text("links_single")}</b>
          <button type="button" className="sp-icon-button" aria-label={text("close")} onClick={() => setMenu(null)}>
            <MdClose />
          </button>
        </div>
      )}
      <BookmarkEditSwitch edit={edit} />
      <div className="sp-pop-in">
        {menuGroups(groups, appearance?.menuOrder).map((group) => (
          <div key={group.name} className="sp-pop-group">
            <h2>
              {layout?.[group.name]?.icon && <ResolvedIcon icon={layout[group.name].icon} width={18} height={18} />}
              {group.name}
            </h2>
            <div className="sp-pop-links" data-icons={icons}>
              <Links group={group} target={target} icons={icons} editing={edit.editing} />
            </div>
          </div>
        ))}
      </div>
      {sides.map((edge) => (
        <i
          key={edge}
          className="sp-stretch"
          data-edge={edge}
          title={text("stretch")}
          aria-hidden="true"
          onPointerDown={box.drag(edge)}
          onDoubleClick={box.reset}
        />
      ))}
    </nav>
  );
  return (
    <div className={`sp-menu ${className}`} ref={area}>
      <button
        type="button"
        className="sp-button"
        aria-label={text("links_single")}
        aria-expanded={open}
        onClick={() => setMenu(open ? null : "*")}
      >
        <MdLink />
        <span className="sp-label">{text("links_single")}</span>
      </button>
      {list && isWindow ? createPortal(list, document.body) : list}
    </div>
  );
}

// A button for each group.
export function LinksRow({ groups, layout, target, icons, view }) {
  const { menu, setMenu, area, followed } = useMenu();
  const [flip, setFlip] = useState(false);
  const edit = useBookmarkEditing(menu !== null, menu);
  const align = useAppearance().appearance?.linksAlign;
  // Near the right edge a list opens towards the left.
  const toggle = (name, event) => {
    setFlip(event.currentTarget.getBoundingClientRect().left + 296 * zoomOf(event.currentTarget) > window.innerWidth);
    setMenu(menu === name ? null : name);
  };
  return (
    <div
      className={`sp-links-row ${view === "small" ? "sp-wide-only" : ""}`}
      data-view={view}
      data-align={align}
      ref={area}
    >
      {groups.map((group) => (
        <div className="sp-menu" key={group.name}>
          <button
            type="button"
            className="sp-button"
            aria-expanded={menu === group.name}
            onClick={(event) => toggle(group.name, event)}
          >
            {/* The names of all groups lie unseen under each one, so that every button is as wide as the widest. */}
            <span className="sp-same">
              <span>
                {layout?.[group.name]?.icon && <ResolvedIcon icon={layout[group.name].icon} width={20} height={20} />}
                {group.name}
              </span>
              {groups.map(({ name }) => (
                <i key={name} data-name={name} data-icon={Boolean(layout?.[name]?.icon)} aria-hidden="true" />
              ))}
            </span>
            {view === "large" && (
              <span className="sp-previews" aria-hidden="true">
                {group.bookmarks
                  .filter((bookmark) => bookmark.icon)
                  .slice(0, 4)
                  .map((bookmark) => (
                    <ResolvedIcon key={bookmark.name} icon={bookmark.icon} width={22} height={22} />
                  ))}
                <small>{group.bookmarks.length}</small>
              </span>
            )}
          </button>
          {menu === group.name && (
            <nav className="sp-pop" data-icons={icons} data-flip={flip} aria-label={group.name} onClick={followed}>
              <BookmarkEditSwitch edit={edit} />
              <Links group={group} target={target} icons={icons} editing={edit.editing} />
            </nav>
          )}
        </div>
      ))}
    </div>
  );
}
