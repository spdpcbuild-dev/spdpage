import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  MdAdd,
  MdArrowBack,
  MdArrowDownward,
  MdArrowUpward,
  MdClose,
  MdEdit,
  MdFullscreen,
  MdFullscreenExit,
  MdGridView,
  MdHistory,
  MdList,
  MdLock,
  MdLockOpen,
  MdMenuBook,
  MdMoreVert,
  MdViewSidebar,
} from "react-icons/md";
import useSWR, { useSWRConfig } from "swr";

import { request, useAppearance } from "../context";
import { displayOrder, useEditor } from "../editor-context";
import { noteColours } from "../note-colours";
import { BOOK_TITLE_LIMIT } from "../note-limits";
import useText from "../text";

import Access from "./access";
import { Field, SaveRow, Select } from "./fields";
import useMovePanel from "./move-panel";
import NoteForm, { NoteImages } from "./note-form";
import NoteText from "./note-text";

const url = "/api/spdpage/notes";
const post = (body) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const useNotes = () => useSWR(url, { refreshInterval: 60_000 }).data;
export const NOTES = "\u0000notes";

// Only section placement and ordering belong to the dashboard configuration.
export function useChange() {
  const { send } = useEditor();
  const { mutate } = useSWRConfig();
  return async (change) => {
    const result = await send(url, post(change), true);
    mutate(url, result ?? undefined, { revalidate: !result });
    return result;
  };
}

function BookForm({ book, busy, onSave, onDelete }) {
  const text = useText();
  const [title, setTitle] = useState(book?.title ?? "");
  const [colour, setColour] = useState(book?.colour ?? "violet");
  const tooLong = title.trim().length > BOOK_TITLE_LIMIT && title.trim() !== book?.title;
  return (
    <form
      className="sp-book-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim() && !tooLong)
          onSave({ action: "saveBook", id: book?.id, revision: book?.revision, title, colour });
      }}
    >
      <Field
        label={text("bookTitle")}
        help={text("spdnoteBookNameLimit").replace("{limit}", BOOK_TITLE_LIMIT)}
        required
        maxLength={Math.max(BOOK_TITLE_LIMIT, book?.title?.length ?? 0)}
        value={title}
        onChange={setTitle}
      />
      <div className="sp-note-tools">
        <span role="group" aria-label={text("bookColour")}>
          {noteColours.map((name) => (
            <button
              key={name}
              type="button"
              className="sp-note-colour"
              data-colour={name}
              aria-label={text("colour_" + name)}
              title={text("colour_" + name)}
              aria-pressed={colour === name}
              onClick={() => setColour(name)}
            />
          ))}
        </span>
      </div>
      {book && !onDelete && <p className="sp-hint">{text("emptyBookFirst")}</p>}
      {book ? (
        <SaveRow busy={busy || tooLong || !title.trim()} onDelete={onDelete} />
      ) : (
        <button type="submit" className="sp-button sp-primary" disabled={busy || tooLong || !title.trim()}>
          <MdAdd />
          {text("addBook")}
        </button>
      )}
    </form>
  );
}

export function NoteList() {
  const text = useText();
  const { busy, data: config } = useEditor();
  const change = useChange();
  const data = useNotes();
  if (!data) return null;
  const own = new Set(config.services.map((group) => group.name));
  const sections = displayOrder(config).filter((name) => own.has(name));
  return (
    <>
      <p className="sp-hint">{text("notesHelp")}</p>
      {data.books.length === 0 ? (
        <BookForm onSave={change} busy={busy} />
      ) : (
        <>
          <p className="sp-hint">{text("booksHelp")}</p>
          <ul className="sp-list">
            {data.books.map((book, index) => (
              <li key={book.id}>
                <div className="sp-list-row">
                  <span className="sp-list-main">{book.title || text("notebook")}</span>
                  {[
                    ["moveUp", MdArrowUpward, index === 0, false],
                    ["moveDown", MdArrowDownward, index === data.books.length - 1, true],
                  ].map(([label, Icon, edge, down]) => (
                    <button
                      key={label}
                      type="button"
                      className="sp-icon-button"
                      aria-label={text(label) + " " + (book.title || text("notebook"))}
                      disabled={busy || edge}
                      onClick={() => change({ action: "moveBook", id: book.id, down })}
                    >
                      <Icon />
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <Select
        label={text("notesPlace")}
        value={sections.includes(data.before) ? data.before : ""}
        disabled={busy}
        options={[...sections.map((name) => [name, text("notesBefore") + " " + name]), ["", text("notesLast")]]}
        onChange={(before) => change({ action: "place", before })}
      />
    </>
  );
}

const errors = {
  changed: "errChanged",
  bookNameLong: "spdnoteBookNameTooLong",
  tooManyBooks: "errTooManyBooks",
  tooManyNotes: "errTooManyNotes",
  nothing: "errNothing",
  noteImage: "errNoteImage",
  pinWrong: "pinWrong",
  pinWait: "pinWait",
  pinInvalid: "pinInvalid",
  pinLocked: "pinLocked",
};

function useNoteChange(session, onResult, onLocked) {
  const { access, loadAccess } = useAppearance();
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState(null);
  const [unlock, setUnlock] = useState(false);
  async function change(body) {
    if (pending.current) return null;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      const options = post(body);
      if (session?.current) options.headers["X-SPDnote-Session"] = session.current;
      const result = await request(url, options);
      if (result.status === 401) {
        setUnlock(true);
        await loadAccess();
        return null;
      }
      if (!result.ok) {
        setError(errors[result.data.error] ?? (result.status === 413 ? "errNoteImage" : "errWrite"));
        if (result.data.error === "changed") mutate(url);
        if (result.data.error === "pinLocked") onLocked?.();
        return null;
      }
      const protectedIds = new Set(result.data.books.filter((book) => book.protected).map((book) => book.id));
      onResult?.(result.data);
      await mutate(
        url,
        { ...result.data, notes: result.data.notes.filter((note) => !protectedIds.has(note.bookId)) },
        { revalidate: false },
      );
      return result.data;
    } catch {
      setError("offline");
      return null;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return { access, change, busy, error, setError, unlock, setUnlock };
}

// Drop on the desired position. Only accept drags that started in this list.
function useReorder(items, action, enabled, change) {
  const source = useRef(null);
  const [over, setOver] = useState(null);
  const clear = () => {
    source.current = null;
    setOver(null);
  };
  return (item) =>
    !enabled || items.length < 2
      ? {}
      : {
          draggable: true,
          "data-destination": over === item.id || undefined,
          onDragStart(event) {
            source.current = { action, id: item.id, revision: item.revision, order: items.map((row) => row.id) };
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("application/x-spdpage-order", action);
          },
          onDragOver(event) {
            if (!source.current || source.current.id === item.id) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            setOver(item.id);
          },
          onDragLeave(event) {
            if (!event.currentTarget.contains(event.relatedTarget)) setOver(null);
          },
          onDrop(event) {
            if (!source.current) return;
            event.preventDefault();
            if (source.current.id !== item.id) change({ ...source.current, targetId: item.id });
            clear();
          },
          onDragEnd: clear,
        };
}

function WindowButton({ label, children, ...props }) {
  return (
    <button type="button" className="sp-button sp-square" title={label} aria-label={label} {...props}>
      {children}
    </button>
  );
}

function PinForm({ book, manage, busy, onSubmit }) {
  const text = useText();
  const [pin, setPin] = useState("");
  const [next, setNext] = useState("");
  const [minutes, setMinutes] = useState(book.minutes ?? 5);
  const [remove, setRemove] = useState(false);
  const field = (label, value, setValue) => (
    <label className="spdnote-pin-field">
      {text(label)}
      <input
        type="password"
        inputMode="numeric"
        autoComplete="off"
        pattern="[0-9]{4,6}"
        maxLength={6}
        required
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </label>
  );
  return (
    <form
      className="sp-book-form spdnote-pin"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(
          manage
            ? { action: "setPin", id: book.id, revision: book.revision, pin, next: remove ? "" : next, minutes }
            : { action: "unlockBook", id: book.id, pin },
        );
        setPin("");
        setNext("");
      }}
    >
      <h3>{text(manage ? "spdnotePinSettings" : "pinLocked")}</h3>
      {book.protected && field("spdnoteCurrentPin", pin, setPin)}
      {manage && (
        <>
          {book.protected && (
            <label>
              <input type="checkbox" checked={remove} onChange={(event) => setRemove(event.target.checked)} />{" "}
              {text("spdnoteRemovePin")}
            </label>
          )}
          {!remove && (
            <>
              {field("spdnoteNewPin", next, setNext)}
              <Select
                label={text("spdnoteIdle")}
                value={String(minutes)}
                options={[1, 5, 10, 15, 30].map((n) => [String(n), String(n)])}
                onChange={(value) => setMinutes(Number(value))}
              />
            </>
          )}
          <p className="sp-hint">{text("spdnotePinHelp")}</p>
        </>
      )}
      <button className="sp-button sp-primary" type="submit" disabled={busy}>
        {text(manage ? "save" : "unlockButton")}
      </button>
    </form>
  );
}

const recentKey = "spdnote-public-recent";
function readRecent() {
  try {
    const data = JSON.parse(localStorage.getItem(recentKey));
    return Array.isArray(data)
      ? data.filter((id) => typeof id === "string" && /^[a-f0-9]{12}$/.test(id)).slice(0, 50)
      : [];
  } catch {
    return [];
  }
}
function useCompact(panel) {
  const [compact, setCompact] = useState(() => typeof window !== "undefined" && window.innerWidth <= 760);
  useEffect(() => {
    const check = () =>
      setCompact(window.innerWidth <= 760 || (panel.current?.clientWidth > 0 && panel.current.clientWidth <= 650));
    check();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(check) : null;
    if (panel.current) observer?.observe(panel.current);
    window.addEventListener("resize", check);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", check);
    };
  }, [panel]);
  return compact;
}

function Notebook({ books, notes, initial, onClose }) {
  const text = useText();
  const [bookId, setBookId] = useState(initial);
  const [selected, select] = useState(null);
  const [view, setView] = useState(initial === "new" ? "new" : "page");
  const [search, setSearch] = useState("");
  const [pane, setPane] = useState(
    initial === "new" ||
      (typeof window !== "undefined" && window.innerWidth > 760) ||
      books.some((item) => item.id === initial && item.protected)
      ? "editor"
      : "pages",
  );
  const [home, setHome] = useState("recent");
  const [tiles, setTiles] = useState(true);
  const [recent, setRecent] = useState(() => {
    const previous = readRecent();
    const first =
      !books.find((item) => item.id === initial)?.protected && notes.find((item) => item.bookId === initial);
    return first && typeof window !== "undefined" && window.innerWidth > 760
      ? [first.id, ...previous.filter((id) => id !== first.id)]
      : previous;
  });
  const [recentMode, setRecentMode] = useState(false);
  const [options, setOptions] = useState(false);
  const [left, setLeft] = useState(true);
  const [right, setRight] = useState(true);
  const [maximized, setMaximized] = useState(false);
  const [privateNotes, setPrivateNotes] = useState([]);
  const [expires, setExpires] = useState(0);
  const [sessionToken, setSessionToken] = useState(null);
  const [pinBusy, setPinBusy] = useState(false);
  const session = useRef(null);
  const lastTouch = useRef(0);
  const editor = useRef(null);
  const panel = useRef(null);
  const compact = useCompact(panel);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const sync = () => {
      if (!panel.current) return;
      panel.current.style.setProperty(
        "--spdnote-view-height",
        window.innerWidth <= 760 ? viewport.height + "px" : "100dvh",
      );
      panel.current.style.setProperty(
        "--spdnote-view-top",
        window.innerWidth <= 760 ? viewport.offsetTop + "px" : "0px",
      );
    };
    sync();
    viewport.addEventListener("resize", sync);
    viewport.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    return () => {
      viewport.removeEventListener("resize", sync);
      viewport.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [panel]);
  const position = useMovePanel(panel, true, "spdpage-notebook");
  const callSession = async (body, token = session.current, keepalive = false) => {
    const options = post(body);
    if (token) options.headers["X-SPDnote-Session"] = token;
    return request(url, { ...options, keepalive });
  };
  const clearSession = () => {
    const token = session.current;
    session.current = null;
    setSessionToken(null);
    setPrivateNotes([]);
    setExpires(0);
    if (token) callSession({ action: "lockBook" }, token, true).catch(() => {});
  };
  const { access, change, busy, error, setError, unlock, setUnlock } = useNoteChange(
    session,
    (result) => {
      if (session.current)
        setPrivateNotes(
          result.notes.filter((note) => result.books.some((book) => book.id === note.bookId && book.protected)),
        );
    },
    () => clearSession(),
  );
  const book = books.find((item) => item.id === bookId);
  const locked = Boolean(book?.protected && !expires);
  const pages = locked ? [] : (book?.protected ? privateNotes : notes).filter((note) => note.bookId === bookId);
  const active = pages.find((item) => item.id === selected) ?? pages[0];
  const publicBooks = new Map(books.filter((item) => !item.protected).map((item) => [item.id, item]));
  const publicNotes = notes.filter((item) => publicBooks.has(item.bookId));
  const recentPages = [
    ...new Set([
      ...recent,
      ...publicNotes
        .filter((item) => item.updatedAt)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((item) => item.id),
    ]),
  ]
    .map((id) => publicNotes.find((item) => item.id === id))
    .filter(Boolean);
  const remember = (page) => {
    if (page && publicBooks.has(page.bookId))
      setRecent((previous) => [page.id, ...previous.filter((id) => id !== page.id)].slice(0, 50));
  };
  useEffect(() => {
    // Store IDs only, and never keep protected notebook entries in the recent list.
    const allowed = new Set(books.filter((item) => !item.protected).map((item) => item.id));
    const ids = new Set(notes.filter((item) => allowed.has(item.bookId)).map((item) => item.id));
    try {
      localStorage.setItem(recentKey, JSON.stringify(recent.filter((id) => ids.has(id))));
    } catch {
      /* private mode */
    }
  }, [recent, books, notes]);
  const shown = (recentMode && !compact ? recentPages : pages).filter((page) =>
    (page.title + "\n" + page.text).toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  );
  const flush = async () => !editor.current || (await editor.current.flush());
  // Clear a session even if the dashboard removes this window or the page is closed.
  useEffect(() => {
    const lock = () => {
      const token = session.current;
      session.current = null;
      if (token) {
        const options = post({ action: "lockBook" });
        fetch(url, {
          ...options,
          headers: { ...options.headers, "X-SPDpage": "1", "X-SPDnote-Session": token },
          keepalive: true,
        }).catch(() => {});
      }
    };
    const reset = () => {
      if (!session.current) {
        setSessionToken(null);
        setPrivateNotes([]);
        setExpires(0);
      }
    };
    window.addEventListener("pageshow", reset);
    window.addEventListener("pagehide", lock);
    return () => {
      window.removeEventListener("pagehide", lock);
      window.removeEventListener("pageshow", reset);
      lock();
    };
  }, []);
  useEffect(() => {
    if (!expires) return undefined;
    const timeout = setTimeout(
      () => {
        const token = session.current;
        session.current = null;
        setSessionToken(null);
        setPrivateNotes([]);
        setExpires(0);
        setView("page");
        if (token)
          request(url, {
            ...post({ action: "lockBook" }),
            headers: { ...post({}).headers, "X-SPDnote-Session": token },
            keepalive: true,
          }).catch(() => {});
      },
      Math.max(0, expires - Date.now()),
    );
    return () => clearTimeout(timeout);
  }, [expires]);
  useEffect(() => {
    const origin = document.activeElement;
    panel.current?.focus();
    return () => origin?.focus?.();
  }, []);
  const touch = async () => {
    const token = session.current;
    // Called only by pointer and keyboard event handlers, never by render.
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();
    if (!token || now - lastTouch.current < 10_000) return;
    lastTouch.current = now;
    try {
      const result = await callSession({ action: "touchBook", id: bookId }, token);
      if (session.current !== token) return;
      if (result.ok) setExpires(result.data.expires);
      else if (result.data.error === "pinLocked") clearSession();
    } catch {
      /* expiry is still enforced on both server and browser */
    }
  };
  const chooseBook = async (id) => {
    if (pinBusy || !(await flush())) return;
    if (id !== bookId) clearSession();
    setBookId(id);
    if (!compact) remember(notes.find((item) => item.bookId === id));
    setRecentMode(false);
    setOptions(false);
    select(null);
    setSearch("");
    setError(null);
    setUnlock(false);
    setView(id === "new" ? "new" : "page");
    setPane(id === "new" || !compact || books.some((item) => item.id === id && item.protected) ? "editor" : "pages");
  };
  const close = async () => {
    if (pinBusy || !(await flush())) return;
    clearSession();
    onClose();
  };
  const show = async (next) => {
    if (!(await flush())) return;
    setError(null);
    setUnlock(false);
    setView(next);
    setOptions(false);
    setPane("editor");
  };
  const addPage = async () => {
    if (!(await flush())) return;
    if (access !== "open") return show("access");
    const result = await change({ action: "save", bookId, title: text("note"), text: "" });
    if (result) {
      const page = result.notes.filter((note) => note.bookId === bookId).at(-1);
      select(page?.id);
      remember(page);
      setView("page");
      setPane("editor");
      setSearch("");
    }
  };
  const selectPage = async (id, fromBook = bookId) => {
    if (!(await flush())) return;
    if (fromBook !== bookId) {
      clearSession();
      setBookId(fromBook);
    }
    remember(notes.find((item) => item.id === id));
    select(id);
    setOptions(false);
    setSearch("");
    setView("page");
    setPane("editor");
  };
  const saveBook = async (values) => {
    const next = await change(values);
    if (!next) return;
    if (!book || view === "new") await chooseBook(next.books.at(-1).id);
    setView("page");
    setPane(compact ? "pages" : "editor");
  };
  const pinAction = async (values) => {
    setError(null);
    if (values.action === "setPin") {
      const next = await change(values);
      if (next) {
        clearSession();
        setView("page");
      }
      return;
    }
    setPinBusy(true);
    try {
      const response = await callSession(values);
      if (!response.ok) setError(errors[response.data.error] ?? "errWrite");
      else {
        session.current = response.data.token;
        setSessionToken(response.data.token);
        lastTouch.current = response.data.expires - book.minutes * 60_000;
        setPrivateNotes(response.data.notes.filter((note) => note.bookId === bookId));
        setExpires(response.data.expires);
        setError(null);
        setPane(compact ? "pages" : "editor");
      }
    } catch {
      setError("offline");
    } finally {
      setPinBusy(false);
    }
  };
  const moveBook = useReorder(books, "moveBook", access === "open" && !busy, async (values) => {
    if (await flush()) change(values);
  });
  const movePage = useReorder(pages, "move", access === "open" && !busy && !search, async (values) => {
    if (await flush()) {
      if (active) select(active.id);
      // The order check is independent from a text revision incremented by the flush.
      change({ ...values, revision: undefined });
    }
  });
  const goHome = async (next = "books") => {
    if (pinBusy || !(await flush())) return;
    if (!compact) return;
    clearSession();
    setSearch("");
    setHome(next);
    setOptions(false);
    setError(null);
    setView("page");
    setPane("home");
  };
  const back = async () => {
    if (pinBusy || !(await flush())) return;
    setOptions(false);
    setError(null);
    setSearch("");
    if (pane === "home") return close();
    if (pane === "pages" || view === "new" || locked) return goHome("books");
    setView("page");
    setPane("pages");
  };
  const showRecentDesktop = async () => {
    if (!(await flush())) return;
    clearSession();
    setRecentMode(true);
    setSearch("");
    setRight(true);
    setView("page");
    setOptions(false);
  };
  const currentTitle = book?.title || text("notebook");
  const isEditing = !locked && access === "open" && (view === "page" || view === "access") && active;
  return createPortal(
    <aside
      className="sp-panel sp-notebook spdnote"
      {...position.look}
      ref={panel}
      role="dialog"
      aria-label="SPDnote"
      tabIndex={-1}
      data-colour={book?.colour || "violet"}
      data-maximized={maximized}
      data-compact={compact || undefined}
      data-pane={pane}
      data-left={left}
      data-right={right}
      onPointerDownCapture={touch}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") close();
        else touch();
      }}
    >
      {compact ? (
        <div className="spdnote-mobile-head">
          {pane !== "home" ? (
            <WindowButton label={text("back")} onClick={back}>
              <MdArrowBack />
            </WindowButton>
          ) : (
            <MdMenuBook aria-hidden="true" />
          )}
          <div className="spdnote-mobile-title">
            <strong>{pane === "home" ? "SPDnote" : view === "new" ? text("addBook") : currentTitle}</strong>
            {pane === "pages" && <small>{text("notes")}</small>}
          </div>
          {pane === "home" && home === "recent" && (
            <WindowButton label={text(tiles ? "rows" : "columns")} onClick={() => setTiles(!tiles)}>
              {tiles ? <MdList /> : <MdGridView />}
            </WindowButton>
          )}
          {pane !== "home" && book && view === "page" && !locked && access === "open" && (
            <WindowButton label={text("spdnoteOptions")} onClick={() => setOptions(!options)} aria-expanded={options}>
              <MdMoreVert />
            </WindowButton>
          )}
          <WindowButton label={text("close")} onClick={close} disabled={pinBusy || busy}>
            <MdClose />
          </WindowButton>
        </div>
      ) : (
        <div className="sp-panel-head sp-grip" onPointerDown={maximized ? undefined : position.onPointerDown}>
          <MdMenuBook aria-hidden="true" />
          <h2>SPDnote</h2>
          <WindowButton label={text("spdnoteBooks")} onClick={() => setLeft(!left)} aria-pressed={left}>
            <MdViewSidebar />
          </WindowButton>
          <WindowButton label={text("notes")} onClick={() => setRight(!right)} aria-pressed={right}>
            <MdList />
          </WindowButton>
          <WindowButton
            label={text(maximized ? "spdnoteRestore" : "spdnoteMaximize")}
            onClick={() => setMaximized(!maximized)}
          >
            {maximized ? <MdFullscreenExit /> : <MdFullscreen />}
          </WindowButton>
          <WindowButton label={text("close")} onClick={close} disabled={pinBusy || busy}>
            <MdClose />
          </WindowButton>
        </div>
      )}
      {compact && options && !locked && pane !== "editor" && (
        <div className="spdnote-options">
          <button type="button" className="sp-button" onClick={() => show("book")}>
            <MdEdit />
            {text("editBook")}
          </button>
          <button type="button" className="sp-button" onClick={() => show("pin")}>
            <MdLock />
            {text("spdnotePinSettings")}
          </button>
          {book?.protected && (
            <button
              type="button"
              className="sp-button"
              onClick={async () => {
                if (await flush()) {
                  clearSession();
                  setOptions(false);
                  setPane("editor");
                }
              }}
            >
              <MdLockOpen />
              {text("pinLocked")}
            </button>
          )}
        </div>
      )}
      {compact && pane === "home" && (
        <div className="spdnote-home">
          <div className="spdnote-segment">
            {[
              ["recent", "spdnoteRecent"],
              ["books", "spdnoteBooks"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={home === value}
                onClick={() => {
                  setHome(value);
                  setSearch("");
                }}
              >
                {text(label)}
              </button>
            ))}
          </div>
          {home === "recent" ? (
            <>
              <input
                className="spdnote-search"
                type="search"
                aria-label={text("search")}
                placeholder={text("search")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <div className="spdnote-recent" data-tiles={tiles}>
                {recentPages
                  .filter((item) =>
                    (item.title + "\n" + item.text).toLocaleLowerCase().includes(search.toLocaleLowerCase()),
                  )
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-colour={publicBooks.get(item.bookId)?.colour || "violet"}
                      aria-label={(item.title || text("note")) + " · " + publicBooks.get(item.bookId)?.title}
                      onClick={() => selectPage(item.id, item.bookId)}
                    >
                      <small>{publicBooks.get(item.bookId)?.title}</small>
                      <strong>{item.title || text("note")}</strong>
                      <span>{item.text.slice(0, 180)}</span>
                    </button>
                  ))}
                {!recentPages.length && <p className="sp-hint">{text("spdnoteNoRecent")}</p>}
              </div>
            </>
          ) : (
            <div className="spdnote-home-books">
              {books.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-colour={item.colour || "violet"}
                  onClick={() => chooseBook(item.id)}
                >
                  <MdMenuBook />
                  <span>{item.title || text("notebook")}</span>
                  {item.protected && <MdLock aria-label={text("pinLocked")} />}
                </button>
              ))}
            </div>
          )}
          <div className="spdnote-mobile-foot">
            <button
              type="button"
              className="sp-button sp-primary"
              onClick={() => {
                if (home === "books" || !books.length) chooseBook("new");
                else if (book && !locked) addPage();
                else {
                  setHome("books");
                  setSearch("");
                }
              }}
            >
              <MdAdd />
              {text(home === "books" || !books.length ? "addBook" : "addNote")}
            </button>
          </div>
        </div>
      )}
      {error && (
        <p className="sp-alert" role="alert">
          {text(error)}
        </p>
      )}
      <div className="sp-book-workspace" hidden={compact && pane === "home"}>
        {!compact && (
          <nav className="spdnote-books" aria-label={text("spdnoteBooks")}>
            {books.map((item) => (
              <button
                key={item.id}
                {...moveBook(item)}
                data-colour={item.colour || "violet"}
                type="button"
                title={item.title || text("notebook")}
                aria-current={bookId === item.id ? "page" : undefined}
                disabled={pinBusy || busy}
                onClick={() => chooseBook(item.id)}
              >
                <MdMenuBook /> <span>{item.title || text("notebook")}</span>
                {item.protected && <MdLock aria-label={text("pinLocked")} />}
              </button>
            ))}
            <button
              type="button"
              className="sp-button sp-primary"
              title={text("addBook")}
              disabled={busy || pinBusy}
              onClick={() => chooseBook("new")}
            >
              <MdAdd />
              {text("addBook")}
            </button>
            <button type="button" className="sp-button spdnote-recent-link" onClick={showRecentDesktop}>
              <MdHistory />
              {text("spdnoteRecent")}
            </button>
          </nav>
        )}
        {(!compact || pane === "editor" || (pane === "pages" && locked)) && (
          <section className="spdnote-center">
            {!compact && (
              <div className="spdnote-heading">
                <MdMenuBook aria-hidden="true" />
                <span className="spdnote-active-book">{view === "new" ? text("addBook") : currentTitle}</span>
                {book && access === "open" && !locked && (
                  <>
                    <WindowButton label={text("editBook")} disabled={busy} onClick={() => show("book")}>
                      <MdEdit />
                    </WindowButton>
                    <WindowButton label={text("spdnotePinSettings")} disabled={busy} onClick={() => show("pin")}>
                      <MdLock />
                    </WindowButton>
                  </>
                )}
                {book?.protected && !locked && (
                  <WindowButton
                    label={text("pinLocked")}
                    onClick={async () => {
                      if (await flush()) {
                        clearSession();
                        setView("page");
                      }
                    }}
                  >
                    <MdLockOpen />
                  </WindowButton>
                )}
              </div>
            )}
            <div className="sp-book-page" data-writing={Boolean(isEditing)}>
              {locked ? (
                <PinForm key={bookId} book={book} busy={pinBusy} onSubmit={pinAction} />
              ) : (view === "new" || view === "book" || view === "pin" || view === "access" || unlock) &&
                access !== "open" ? (
                <Access />
              ) : view === "new" || view === "book" ? (
                <>
                  {!compact && (
                    <WindowButton label={text("back")} onClick={() => show("page")}>
                      <MdArrowBack />
                    </WindowButton>
                  )}
                  <BookForm
                    key={bookId}
                    book={view === "book" ? book : undefined}
                    busy={busy}
                    onSave={saveBook}
                    onDelete={
                      view === "book" && book && !pages.length
                        ? async () => {
                            const next = await change({ action: "deleteBook", id: book.id, revision: book.revision });
                            if (next) await chooseBook(next.books[0]?.id ?? "new");
                          }
                        : null
                    }
                  />
                </>
              ) : view === "pin" && book ? (
                <>
                  {!compact && (
                    <WindowButton label={text("back")} onClick={() => show("page")}>
                      <MdArrowBack />
                    </WindowButton>
                  )}
                  <PinForm key={bookId} book={book} manage busy={busy} onSubmit={pinAction} />
                </>
              ) : active ? (
                <article className="sp-notes">
                  {access === "open" ? (
                    <NoteForm
                      key={active.id}
                      bookId={bookId}
                      entry={active}
                      colour={book.colour || "violet"}
                      busy={busy}
                      onSave={change}
                      flushRef={editor}
                      session={sessionToken}
                      compact={compact}
                      menuOpen={options}
                      onDelete={async (item) => {
                        const next = await change({ action: "delete", id: item.id, revision: item.revision });
                        if (next) {
                          select(null);
                          if (compact) setPane("pages");
                        }
                        return next;
                      }}
                    />
                  ) : (
                    <div className="sp-note-paper" data-colour={book.colour || "violet"}>
                      <h3>
                        <span className="sp-note-name">{active.title || text("note")}</span>
                        <WindowButton label={text("edit")} onClick={() => show("access")}>
                          <MdEdit />
                        </WindowButton>
                      </h3>
                      <NoteText onTick={() => show("access")}>{active.text}</NoteText>
                      <NoteImages images={active.images} session={sessionToken} />
                    </div>
                  )}
                </article>
              ) : (
                <div className="spdnote-empty">
                  <p className="sp-hint">{text("emptyBook")}</p>
                  {book && compact && (
                    <button type="button" className="sp-button sp-primary" onClick={addPage}>
                      <MdAdd />
                      {text("addNote")}
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        )}
        {(!compact || (pane === "pages" && !locked)) && (
          <nav className="spdnote-pages" aria-label={text("notes")}>
            {book && (!locked || (recentMode && !compact)) && (
              <>
                {!locked && (
                  <button
                    type="button"
                    className="sp-button sp-primary spdnote-add-page"
                    title={text("addNote")}
                    disabled={busy}
                    onClick={addPage}
                  >
                    <MdAdd />
                    {text("addNote")}
                  </button>
                )}
                <input
                  type="search"
                  aria-label={text("search")}
                  placeholder={text("search")}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <div className="spdnote-page-list">
                  {shown.map((item) => (
                    <button
                      key={item.id}
                      {...(!recentMode ? movePage(item) : {})}
                      title={item.title || text("note")}
                      type="button"
                      disabled={busy}
                      data-colour={books.find((row) => row.id === item.bookId)?.colour || "violet"}
                      aria-current={active?.id === item.id ? "page" : undefined}
                      onClick={() => selectPage(item.id, item.bookId)}
                    >
                      {item.title || text("note")}
                    </button>
                  ))}
                  {!shown.length && <p className="sp-hint">{text("emptyBook")}</p>}
                </div>
              </>
            )}
          </nav>
        )}
      </div>
      {position.floating &&
        !maximized &&
        ["l", "r", "b", "lb", "rb"].map((edge) => (
          <i
            key={edge}
            className="sp-stretch"
            data-edge={edge}
            title={text("stretch")}
            aria-hidden="true"
            onPointerDown={position.resize(edge)}
          />
        ))}
    </aside>,
    document.body,
  );
}

export function Notes({ books, notes }) {
  const text = useText();
  const [open, setOpen] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const { access, change, busy, error } = useNoteChange();
  const moveBook = useReorder(books, "moveBook", access === "open" && !busy, change);
  return (
    <div className="sp-book-tiles">
      {error && (
        <p className="sp-alert" role="alert">
          {text(error)}
        </p>
      )}
      <div className="sp-book-grid" data-expanded={expanded || undefined}>
        {books.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className="sp-book-tile"
            data-over-limit={index >= 10 || undefined}
            {...moveBook(item)}
            disabled={busy}
            data-colour={item.colour || "violet"}
            title={item.title || text("notebook")}
            onClick={() => setOpen(item.id)}
          >
            <MdMenuBook aria-hidden="true" />
            <span>{item.title || text("notebook")}</span>
            {item.protected && <MdLock aria-label={text("pinLocked")} />}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="sp-book-add"
        aria-label={text("addBook")}
        title={text("addBook")}
        onClick={() => setOpen("new")}
      >
        <MdAdd />
      </button>
      {books.length > 10 && (
        <button
          type="button"
          className="sp-book-more sp-button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {text(expanded ? "spdnoteShowLess" : "spdnoteShowMore")}
          {!expanded && " (" + (books.length - 10) + ")"}
        </button>
      )}
      {open && <Notebook books={books} notes={notes} initial={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
