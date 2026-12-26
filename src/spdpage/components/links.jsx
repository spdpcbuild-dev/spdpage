import ResolvedIcon from "components/resolvedicon";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MdClose, MdContentCopy, MdEdit, MdLink, MdSettings } from "react-icons/md";

import { copyAddress, privateAddress } from "../bookmark-address";
import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import { menuGroups } from "../menu-order";
import useText from "../text";
import { zoomOf } from "../zoom";

import useMenuBox from "./menu-box";

function LinkItem({ bookmark, group, target, icons, editing, entry }) {
  const text = useText();
  const { access, openBookmark } = useEditor();
  const timer = useRef(null);
  const started = useRef(null);
  const held = useRef(false);
  const unlocked = access === "open";
  const comment = unlocked ? entry?.main?.comment : "";
  const address = unlocked ? privateAddress(comment, bookmark.href) : "";
  const edit = () => openBookmark?.(group.name, bookmark.name);
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="sp-bookmark-item">
      <a
        href={bookmark.href}
        target={bookmark.target ?? target ?? "_blank"}
        rel="noreferrer"
        title={icons ? bookmark.name : undefined}
        aria-label={icons ? bookmark.name : undefined}
        onContextMenu={(event) => {
          if (unlocked && address && event.ctrlKey) {
            event.preventDefault();
            copyAddress(address);
          }
        }}
        onPointerDown={(event) => {
          held.current = false;
          if (!unlocked || event.pointerType !== "touch") return;
          started.current = [event.clientX, event.clientY];
          timer.current = setTimeout(() => {
            held.current = true;
            edit();
          }, 550);
        }}
        onPointerMove={(event) => {
          if (
            started.current &&
            Math.hypot(event.clientX - started.current[0], event.clientY - started.current[1]) > 12
          )
            cancel();
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onPointerLeave={cancel}
        onClick={(event) => {
          if (held.current) {
            event.preventDefault();
            event.stopPropagation();
            held.current = false;
          }
        }}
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
      {unlocked && editing && (
        <button type="button" className="sp-icon-button" aria-label={`${text("edit")} ${bookmark.name}`} onClick={edit}>
          <MdEdit />
        </button>
      )}
      {unlocked && address && (
        <div className="sp-private-comment">
          <span>{address}</span>
          <button
            type="button"
            className="sp-icon-button"
            aria-label={text("copyAddress")}
            onClick={() => copyAddress(address)}
          >
            <MdContentCopy />
          </button>
        </div>
      )}
    </div>
  );
}

function Links({ group, target, icons, editing }) {
  const { access, data } = useEditor();
  const entries = access === "open" ? (data?.bookmarks?.find(({ name }) => name === group.name)?.items ?? []) : [];
  return group.bookmarks.map((bookmark) => (
    <LinkItem
      key={`${bookmark.name}-${bookmark.href}`}
      group={group}
      bookmark={bookmark}
      target={target}
      icons={icons}
      editing={editing}
      entry={entries.find((entry) => entry.name === bookmark.name && entry.main?.href === bookmark.href)}
    />
  ));
}

function useBookmarkEditing(open) {
  const { access, load } = useEditor();
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (open && access === "open") load?.();
  }, [open, access, load]);
  return {
    editing: access === "open" && editing,
    toggle: () => setEditing((current) => !current),
    allowed: access === "open",
  };
}

function BookmarkGear({ edit }) {
  const text = useText();
  if (!edit.allowed) return null;
  return (
    <button
      type="button"
      className="sp-icon-button"
      aria-label={text("editBookmarks")}
      aria-pressed={edit.editing}
      onClick={edit.toggle}
    >
      <MdSettings />
    </button>
  );
}

// One open list at a time; a click elsewhere, Escape or following a link folds it.
function useMenu(stays = false) {
  const [menu, setMenu] = useState(null);
  const area = useRef(null);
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
  const followed = (event) => !stays && event.target.closest("a") && setTimeout(() => setMenu(null));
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
      <BookmarkGear edit={edit} />
      <div className="sp-pop-in">
        {menuGroups(groups, appearance?.menuOrder).map((group) => (
          <div key={group.name} data-icons={icons}>
            <h2>
              {layout?.[group.name]?.icon && <ResolvedIcon icon={layout[group.name].icon} width={18} height={18} />}
              {group.name}
            </h2>
            <Links group={group} target={target} icons={icons} editing={edit.editing} />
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
  const edit = useBookmarkEditing(menu !== null);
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
              <BookmarkGear edit={edit} />
              <Links group={group} target={target} icons={icons} editing={edit.editing} />
            </nav>
          )}
        </div>
      ))}
    </div>
  );
}
