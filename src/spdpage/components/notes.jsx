import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MdAdd, MdArrowBack, MdArrowDownward, MdArrowUpward, MdClose, MdEdit, MdMenuBook } from "react-icons/md";
import useSWR, { useSWRConfig } from "swr";

import { request, useAppearance } from "../context";
import { displayOrder, useEditor } from "../editor-context";
import { noteColours } from "../note-colours";
import useText from "../text";

import Access from "./access";
import { Field, SaveRow, Select } from "./fields";
import useMovePanel from "./move-panel";
import NoteForm, { DeleteNote, NoteImages } from "./note-form";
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
};

function useNoteChange() {
  const { access, loadAccess } = useAppearance();
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [unlock, setUnlock] = useState(false);
  async function change(body) {
    if (busy) return null;
    setBusy(true);
    setError(null);
    try {
      const result = await request(url, post(body));
      if (result.status === 401) {
        setUnlock(true);
        await loadAccess();
        return null;
      }
      if (!result.ok) {
        setError(errors[result.data.error] ?? (result.status === 413 ? "errNoteImage" : "errWrite"));
        if (result.data.error === "changed") mutate(url);
        return null;
      }
      await mutate(url, result.data, { revalidate: false });
      return result.data;
    } catch {
      setError("offline");
      return null;
    } finally {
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

function Notebook({ book, notes, onSelect, onClose }) {
  const text = useText();
  const { access, change, busy, error, setError, unlock, setUnlock } = useNoteChange();
  const panel = useRef(null);
  const position = useMovePanel(panel, true, "spdpage-notebook");
  const [view, setView] = useState(book ? "read" : "book");
  const [selected, select] = useState(notes[0]?.id ?? null);
  const [editing, edit] = useState(null);
  const active = notes.find((item) => item.id === selected) ?? notes[0];
  const title = book ? book.title || text("notebook") : text("addBook");
  const locked = access !== "open" && (view !== "read" || unlock);

  useEffect(() => {
    const origin = document.activeElement;
    panel.current?.focus();
    return () => origin?.focus?.();
  }, []);
  useEffect(() => {
    panel.current?.querySelector(".sp-book-page")?.scrollTo?.(0, 0);
  }, [active?.id, view]);

  function show(next, entry = null) {
    setError(null);
    setUnlock(false);
    edit(entry);
    setView(next);
  }
  const movePage = useReorder(notes, "move", !busy && access === "open", (values) => {
    if (active) select(active.id);
    change(values);
  });
  const deletePage = (item) => savePage({ action: "delete", id: item.id, revision: item.revision });
  const savePage = async (values) => {
    const next = await change(values);
    if (!next) return false;
    select(values.action === "delete" ? null : (values.id ?? next.notes.at(-1).id));
    show("read");
    return true;
  };
  const saveBook = async (values) => {
    const next = await change(values);
    if (!next) return;
    if (book) show("read");
    else onSelect(next.books.at(-1).id);
  };
  const back = () => {
    if (busy) return;
    if (book && (view !== "read" || locked)) show("read");
    else onClose();
  };
  return createPortal(
    <aside
      className="sp-panel sp-notebook"
      {...position.look}
      ref={panel}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      data-colour={book?.colour || "violet"}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") back();
      }}
    >
      <div className="sp-panel-head sp-grip" onPointerDown={position.onPointerDown}>
        {book && (view !== "read" || locked) ? (
          <button
            type="button"
            className="sp-button sp-square"
            aria-label={text("back")}
            title={text("back")}
            onClick={back}
          >
            <MdArrowBack />
          </button>
        ) : (
          <MdMenuBook aria-hidden="true" />
        )}
        <h2>{title}</h2>
        {book && view === "read" && !locked && (
          <button
            type="button"
            className="sp-button sp-square"
            aria-label={text("editBook")}
            title={text("editBook")}
            disabled={busy}
            onClick={() => show("book", book)}
          >
            <MdEdit />
          </button>
        )}
        <button
          type="button"
          className="sp-button sp-square"
          aria-label={text("close")}
          title={text("close")}
          onClick={onClose}
          disabled={busy}
        >
          <MdClose />
        </button>
      </div>
      {error && (
        <p className="sp-alert" role="alert">
          {text(error)}
        </p>
      )}
      <div className="sp-book-workspace">
        {book && (
          <nav aria-label={text("notes")}>
            <button
              type="button"
              className="sp-button sp-primary"
              title={text("addNote")}
              aria-label={text("addNote")}
              disabled={busy}
              onClick={() => show("write")}
            >
              <MdAdd />
              {text("addNote")}
            </button>
            {notes.map((item, index) => (
              <button
                key={item.id}
                {...movePage(item)}
                title={item.title || text("note") + " " + (index + 1)}
                type="button"
                disabled={busy}
                data-colour={item.colour || "violet"}
                aria-current={(view === "write" ? editing?.id : active?.id) === item.id ? "page" : undefined}
                onClick={() => {
                  select(item.id);
                  show("read");
                }}
              >
                {item.title || text("note") + " " + (index + 1)}
              </button>
            ))}
          </nav>
        )}
        <div className="sp-book-page" data-writing={!locked && view === "write"}>
          {locked ? (
            <Access />
          ) : view === "book" ? (
            <BookForm
              book={editing}
              busy={busy}
              onSave={saveBook}
              onDelete={
                book && !notes.length
                  ? async () => {
                      if (await change({ action: "deleteBook", id: book.id, revision: book.revision })) onClose();
                    }
                  : null
              }
            />
          ) : view === "write" || active ? (
            <article className="sp-notes">
              {view === "write" ? (
                <NoteForm
                  key={editing?.id ?? "new"}
                  bookId={book.id}
                  entry={editing}
                  busy={busy}
                  onSave={savePage}
                  onDelete={deletePage}
                />
              ) : (
                <div className="sp-note-paper" data-colour={active.colour || undefined}>
                  <h3>
                    <span className="sp-note-name">{active.title || text("note")}</span>
                    {access === "open" && (
                      <DeleteNote key={active.id} entry={active} busy={busy} onDelete={deletePage} />
                    )}
                    <button
                      type="button"
                      className="sp-button sp-square"
                      aria-label={text("edit")}
                      title={text("edit")}
                      disabled={busy}
                      onClick={() => show("write", active)}
                    >
                      <MdEdit />
                    </button>
                  </h3>
                  <NoteText
                    onTick={(line, content) => {
                      if (access !== "open") setUnlock(true);
                      else change({ action: "tick", id: active.id, revision: active.revision, line, content });
                    }}
                  >
                    {active.text}
                  </NoteText>
                  <NoteImages images={active.images} />
                </div>
              )}
            </article>
          ) : (
            <p className="sp-hint">{text("emptyBook")}</p>
          )}
          {view !== "write" && <p className="sp-hint sp-book-privacy">{text("notesHelp")}</p>}
        </div>
      </div>
      {position.floating &&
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
  const book = books.find((item) => item.id === open);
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
      {(book || open === "new") && (
        <Notebook
          key={open}
          book={book}
          notes={notes.filter((item) => item.bookId === open)}
          onSelect={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
