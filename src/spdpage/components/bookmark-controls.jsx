import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MdContentCopy, MdEdit, MdFormatListBulleted } from "react-icons/md";

import { copyAddress, privateAddress } from "../bookmark-address";
import { useEditor } from "../editor-context";
import useText from "../text";
import { zoomOf } from "../zoom";

import Toggle from "./toggle";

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
  const comment = unlocked ? entry?.main?.comment?.trim() || address : "";
  const [anchor, setAnchor] = useState(null);
  const edit = () => openBookmark?.(groupName, bookmark.name, bookmark.href);
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    unlocked,
    address,
    comment,
    anchor,
    setAnchor,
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
            } else if (comment && event.ctrlKey && event.button === 0) {
              event.preventDefault();
              event.stopPropagation();
              setAnchor(anchor ? null : event.currentTarget);
            }
          },
        }
      : {},
  };
}

// A menu scrolls. A native popover stays attached to the item in the DOM but is not
// clipped by its scroll container, including the last row and the icon-only layout.
function PrivateComment({ controls }) {
  const text = useText();
  const ref = useRef(null);
  const { anchor, setAnchor } = controls;
  useLayoutEffect(() => {
    const note = ref.current;
    const rect = anchor.getBoundingClientRect();
    note.showPopover?.();
    const bounds = note.getBoundingClientRect();
    const zoom = zoomOf(note);
    const left = Math.max(4, Math.min(rect.left, window.innerWidth - bounds.width - 4));
    const top = rect.bottom + bounds.height < window.innerHeight ? rect.bottom + 1 : rect.top - bounds.height - 1;
    note.style.left = `${left / zoom}px`;
    note.style.top = `${Math.max(4, top) / zoom}px`;
    const hide = () => setAnchor(null);
    const outside = (event) => {
      if (!note.contains(event.target) && !anchor.contains(event.target)) hide();
    };
    const escape = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      hide();
      anchor.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside, true);
    document.addEventListener("keydown", escape, true);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      note.hidePopover?.();
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside, true);
      document.removeEventListener("keydown", escape, true);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [anchor, setAnchor]);
  return (
    <div ref={ref} popover="manual" className="sp-private-comment">
      <span>{controls.comment}</span>
      {controls.address && (
        <button
          type="button"
          className="sp-icon-button"
          aria-label={text("copyAddress")}
          onClick={() => copyAddress(controls.address)}
        >
          <MdContentCopy />
        </button>
      )}
    </div>
  );
}

export function BookmarkTools({ bookmark, editing, controls }) {
  const text = useText();
  if (!controls.unlocked) return null;
  return (
    <>
      {editing && (
        <button
          type="button"
          className="sp-icon-button"
          data-managed={controls.managed || undefined}
          title={controls.managed ? text("discoveryManaged") : undefined}
          aria-label={`${text("edit")} ${bookmark.name}`}
          onClick={controls.edit}
        >
          <MdEdit />
        </button>
      )}
      {controls.comment && controls.anchor && <PrivateComment controls={controls} />}
    </>
  );
}

export function useBookmarkEditing(open, scope = "bookmarks") {
  const { access, load, openBookmarks } = useEditor();
  const key = open && access === "open" ? scope : null;
  const [mode, setMode] = useState({ key: null, editing: false, status: null });
  const editing = key !== null && mode.key === key && mode.editing;
  const status = key !== null && mode.key === key ? mode.status : null;
  useEffect(() => {
    if (open && access === "open") load?.();
  }, [open, access, load]);
  // Closing a panel (or locking access) ends only its own edit session.
  useEffect(() => {
    if (mode.key !== null && mode.key !== key) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode({ key: null, editing: false, status: null });
    }
  }, [key, mode.key]);
  useEffect(() => {
    if (status !== "disabled") return undefined;
    const timer = setTimeout(() => setMode((current) => ({ ...current, status: null })), 5000);
    return () => clearTimeout(timer);
  }, [status, key]);
  return {
    editing,
    status,
    toggle: (next) => {
      if (key !== null) setMode({ key, editing: next, status: next ? "enabled" : "disabled" });
    },
    allowed: key !== null,
    openList: openBookmarks,
  };
}

export function BookmarkEditSwitch({ edit }) {
  const text = useText();
  if (!edit.allowed) return null;
  return (
    <div className="sp-bookmark-edit-bar">
      <Toggle aria-label={text("editBookmarks")} checked={edit.editing} onChange={edit.toggle} />
      {edit.status && (
        <span className="sp-bookmark-edit-status" role="status" data-state={edit.status}>
          {text(edit.status === "enabled" ? "bookmarkEditEnabled" : "bookmarkEditDisabled")}
        </span>
      )}
      {edit.editing && edit.openList && (
        <button
          type="button"
          className="sp-icon-button"
          aria-label={text("bookmarks")}
          title={text("bookmarks")}
          onClick={edit.openList}
        >
          <MdFormatListBulleted aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
