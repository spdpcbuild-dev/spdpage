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
  MdList,
  MdLock,
  MdLockOpen,
  MdMenuBook,
  MdViewSidebar,
} from "react-icons/md";
import useSWR, { useSWRConfig } from "swr";

import { request, useAppearance } from "../context";
import { displayOrder, useEditor } from "../editor-context";
import { noteColours } from "../note-colours";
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
  return (
    <form
      className="sp-book-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim()) onSave({ action: "saveBook", id: book?.id, revision: book?.revision, title, colour });
      }}
    >
      <Field label={text("bookTitle")} required maxLength={120} value={title} onChange={setTitle} />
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
        <SaveRow busy={busy} onDelete={onDelete} />
      ) : (
        <button type="submit" className="sp-button sp-primary" disabled={busy || !title.trim()}>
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

function Notebook({ books, notes, initial, onClose }) {
  const text = useText();
  const [bookId, setBookId] = useState(initial);
  const [selected, select] = useState(null);
  const [view, setView] = useState(initial === "new" ? "new" : "page");
  const [search, setSearch] = useState("");
  const [pane, setPane] = useState("editor");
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
  const shown = pages.filter((page) =>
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
    select(null);
    setSearch("");
    setError(null);
    setUnlock(false);
    setView(id === "new" ? "new" : "page");
    setPane(id === "new" || books.some((item) => item.id === id && item.protected) ? "editor" : "pages");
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
    setPane("editor");
  };
  const addPage = async () => {
    if (!(await flush())) return;
    if (access !== "open") return show("access");
    const result = await change({ action: "save", bookId, title: text("note"), text: "" });
    if (result) {
      select(result.notes.filter((note) => note.bookId === bookId).at(-1)?.id);
      setView("page");
      setPane("editor");
      setSearch("");
    }
  };
  const selectPage = async (id) => {
    if (!(await flush())) return;
    select(id);
    setView("page");
    setPane("editor");
  };
  const saveBook = async (values) => {
    const next = await change(values);
    if (!next) return;
    if (!book || view === "new") await chooseBook(next.books.at(-1).id);
    setView("page");
    setPane("editor");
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
        setPane("editor");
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
      <div className="sp-panel-head sp-grip" onPointerDown={maximized ? undefined : position.onPointerDown}>
        <MdMenuBook aria-hidden="true" />
        <h2>SPDnote</h2>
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
      <div className="spdnote-heading">
        <WindowButton
          label={text("spdnoteBooks")}
          onClick={() => {
            setLeft(!left);
            setPane("books");
          }}
        >
          <MdViewSidebar />
        </WindowButton>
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
        <WindowButton
          label={text("notes")}
          onClick={() => {
            setRight(!right);
            setPane("pages");
          }}
        >
          <MdList />
        </WindowButton>
      </div>
      <div className="spdnote-mobile-nav">
        {["books", "pages", "editor"].map((item, index) => (
          <button
            key={item}
            type="button"
            className="sp-button"
            aria-pressed={pane === item}
            title={text(["spdnoteBooks", "notes", "note"][index])}
            onClick={() => setPane(item)}
          >
            {text(["spdnoteBooks", "notes", "note"][index])}
          </button>
        ))}
      </div>
      {error && (
        <p className="sp-alert" role="alert">
          {text(error)}
        </p>
      )}
      <div className="sp-book-workspace">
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
        </nav>
        <div className="sp-book-page" data-writing={Boolean(isEditing)}>
          {locked ? (
            <PinForm key={bookId} book={book} busy={pinBusy} onSubmit={pinAction} />
          ) : (view === "new" || view === "book" || view === "pin" || view === "access" || unlock) &&
            access !== "open" ? (
            <Access />
          ) : view === "new" || view === "book" ? (
            <>
              <WindowButton label={text("back")} onClick={() => show("page")}>
                <MdArrowBack />
              </WindowButton>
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
              <WindowButton label={text("back")} onClick={() => show("page")}>
                <MdArrowBack />
              </WindowButton>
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
                  onDelete={async (item) => {
                    const next = await change({ action: "delete", id: item.id, revision: item.revision });
                    if (next) select(null);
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
            <p className="sp-hint">{text("emptyBook")}</p>
          )}
        </div>
        <nav className="spdnote-pages" aria-label={text("notes")}>
          {book && !locked && (
            <>
              <button
                type="button"
                className="sp-button sp-primary"
                title={text("addNote")}
                disabled={busy}
                onClick={addPage}
              >
                <MdAdd />
                {text("addNote")}
              </button>
              <input
                type="search"
                aria-label={text("search")}
                placeholder={text("search")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {shown.map((item) => (
                <button
                  key={item.id}
                  {...movePage(item)}
                  title={item.title || text("note")}
                  type="button"
                  disabled={busy}
                  data-colour={book.colour || "violet"}
                  aria-current={active?.id === item.id ? "page" : undefined}
                  onClick={() => selectPage(item.id)}
                >
                  {item.title || text("note")}
                </button>
              ))}
            </>
          )}
        </nav>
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
  const { access, change, busy, error } = useNoteChange();
  const moveBook = useReorder(books, "moveBook", access === "open" && !busy, change);
  return (
    <div className="sp-book-tiles">
      {error && (
        <p className="sp-alert" role="alert">
          {text(error)}
        </p>
      )}
      {books.map((item) => (
        <button
          key={item.id}
          type="button"
          className="sp-book-tile"
          {...moveBook(item)}
          disabled={busy}
          data-colour={item.colour || "violet"}
          onClick={() => setOpen(item.id)}
        >
          <MdMenuBook aria-hidden="true" />
          <span>{item.title || text("notebook")}</span>
          {item.protected && <MdLock aria-label={text("pinLocked")} />}
        </button>
      ))}
      <button
        type="button"
        className="sp-book-add"
        aria-label={text("addBook")}
        title={text("addBook")}
        onClick={() => setOpen("new")}
      >
        <MdAdd />
      </button>
      {open && <Notebook books={books} notes={notes} initial={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
