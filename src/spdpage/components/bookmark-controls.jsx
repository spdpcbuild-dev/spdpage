import { useEffect, useRef, useState } from "react";
import { MdContentCopy, MdEdit, MdSettings } from "react-icons/md";

import { copyAddress, privateAddress } from "../bookmark-address";
import { useEditor } from "../editor-context";
import useText from "../text";

export function useBookmarkControls(bookmark, groupName) {
  const { access, data, openBookmark } = useEditor();
  const entry =
    groupName && access === "open"
      ? data?.bookmarks
          ?.find(({ name }) => name === groupName)
          ?.items?.find(({ name, main }) => name === bookmark.name && main?.href === bookmark.href)
      : null;
  const timer = useRef(null);
  const started = useRef(null);
  const held = useRef(false);
  const unlocked = Boolean(groupName) && access === "open";
  const address = unlocked ? privateAddress(entry?.main?.comment, bookmark.href) : "";
  const edit = () => openBookmark?.(groupName, bookmark.name, bookmark.href);
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    unlocked,
    address,
    edit,
    managed: Boolean(entry?.managed),
    handlers: unlocked
      ? {
          onContextMenu: (event) => {
            if (event.nativeEvent.pointerType === "touch") event.preventDefault();
            if (address && event.ctrlKey) {
              event.preventDefault();
              copyAddress(address);
            }
          },
          onPointerDown: (event) => {
            held.current = false;
            if (event.pointerType !== "touch") return;
            started.current = [event.clientX, event.clientY];
            timer.current = setTimeout(() => {
              held.current = true;
              edit();
            }, 550);
          },
          onPointerMove: (event) => {
            if (
              started.current &&
              Math.hypot(event.clientX - started.current[0], event.clientY - started.current[1]) > 12
            )
              cancel();
          },
          onPointerUp: cancel,
          onPointerCancel: cancel,
          onPointerLeave: cancel,
          onClick: (event) => {
            if (held.current) {
              event.preventDefault();
              event.stopPropagation();
              held.current = false;
            }
          },
        }
      : {},
  };
}

export function BookmarkTools({ bookmark, editing, controls }) {
  const text = useText();
  if (!controls.unlocked) return null;
  return (
    <>
      {editing && controls.managed && <span className="sp-hint">{text("discoveryManaged")}</span>}
      {editing && (
        <button
          type="button"
          className="sp-icon-button"
          aria-label={`${text("edit")} ${bookmark.name}`}
          onClick={controls.edit}
        >
          <MdEdit />
        </button>
      )}
      {controls.address && (
        <div className="sp-private-comment">
          <span>{controls.address}</span>
          <button
            type="button"
            className="sp-icon-button"
            aria-label={text("copyAddress")}
            onClick={() => copyAddress(controls.address)}
          >
            <MdContentCopy />
          </button>
        </div>
      )}
    </>
  );
}

export function useBookmarkEditing(open) {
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

export function BookmarkGear({ edit }) {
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
