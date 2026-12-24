import { useState } from "react";
import { MdAdd, MdArrowDownward, MdArrowUpward, MdCheckBox, MdCheckBoxOutlineBlank, MdEdit } from "react-icons/md";
import useSWR, { useSWRConfig } from "swr";

import { request } from "../context";
import { displayOrder, useEditor } from "../editor-context";
import useText from "../text";

import { Field, SaveRow, Select, TextArea } from "./fields";

const url = "/api/spdpage/notes";
const box = /^\s*(?:[-*]\s+)?\[([ xX])\]\s?(.*)$/;
const post = (body) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const useNotes = () => useSWR(url, { refreshInterval: 60_000 }).data;

function Linked({ children }) {
  return children.split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/).map((part, index) =>
    index % 2 ? (
      <a key={index} href={part} target="_blank" rel="noreferrer">
        {part.replace(/^https?:\/\//, "")}
      </a>
    ) : (
      part
    ),
  );
}

// Stands among the sections; the name cannot clash with one of theirs.
export const NOTES = "\u0000notes";

export function Notes({ notes }) {
  const text = useText();
  const { start } = useEditor();
  const { mutate } = useSWRConfig();

  const tick = async (id, line, content) => {
    const result = await request(url, post({ action: "tick", id, line, content })).catch(() => null);
    if (result?.ok) mutate(url, result.data, { revalidate: false });
    else if (result?.status === 401) start({ page: "notes" });
    else mutate(url);
  };

  return (
    <div className="sp-notes">
      {notes.map((note) => (
        <article key={note.id}>
          <h3>
            <span>{note.title || text("note")}</span>
            <button
              type="button"
              className="sp-icon-button"
              aria-label={`${text("edit")}: ${note.title || text("note")}`}
              onClick={() => start({ page: "note", entry: note })}
            >
              <MdEdit />
            </button>
          </h3>
          {note.text.split("\n").map((line, index) => {
            const [, mark, label] = line.match(box) ?? [];
            if (mark === undefined) {
              return (
                <p key={index}>
                  <Linked>{line.replace(/^(\s*)[-*]\s/, "$1• ") || "\u00a0"}</Linked>
                </p>
              );
            }
            const done = mark !== " ";
            return (
              <div key={index} className="sp-tick" data-done={done}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={done}
                  aria-label={label}
                  onClick={() => tick(note.id, index, line)}
                >
                  {done ? <MdCheckBox /> : <MdCheckBoxOutlineBlank />}
                </button>
                <span>
                  <Linked>{label}</Linked>
                </span>
              </div>
            );
          })}
        </article>
      ))}
    </div>
  );
}

export function useChange() {
  const { send } = useEditor();
  const { mutate } = useSWRConfig();
  return async (change) => {
    const result = await send(url, post(change), true);
    mutate(url, result ?? undefined, { revalidate: !result });
    return result;
  };
}

export function NoteList() {
  const text = useText();
  const { go, busy, data: config } = useEditor();
  const change = useChange();
  const data = useNotes();
  if (!data) return null;
  const own = new Set(config.services.map((group) => group.name));
  const sections = displayOrder(config).filter((name) => own.has(name));
  return (
    <>
      <p className="sp-hint">{text("notesHelp")}</p>
      {data.notes.length > 0 && (
        <ul className="sp-list">
          {data.notes.map((note, index) => (
            <li key={note.id}>
              <div className="sp-list-row">
                <button type="button" className="sp-list-main" onClick={() => go({ page: "note", entry: note })}>
                  {note.title || note.text.split("\n")[0].slice(0, 60)}
                </button>
                {[
                  ["moveUp", MdArrowUpward, index === 0, false],
                  ["moveDown", MdArrowDownward, index === data.notes.length - 1, true],
                ].map(([label, Icon, edge, down]) => (
                  <button
                    key={label}
                    type="button"
                    className="sp-icon-button"
                    aria-label={`${text(label)}: ${note.title || text("note")}`}
                    disabled={busy || edge}
                    onClick={() => change({ action: "move", id: note.id, down })}
                  >
                    <Icon />
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="sp-button" onClick={() => go({ page: "note" })}>
        <MdAdd />
        {text("addNote")}
      </button>
      <Select
        label={text("notesPlace")}
        value={sections.includes(data.before) ? data.before : ""}
        disabled={busy}
        options={[...sections.map((name) => [name, `${text("notesBefore")} ${name}`]), ["", text("notesLast")]]}
        onChange={(before) => change({ action: "place", before })}
      />
    </>
  );
}

export function NoteForm() {
  const text = useText();
  const { view, go, busy } = useEditor();
  const change = useChange();
  const { entry } = view;
  const [title, setTitle] = useState(entry?.title ?? "");
  const [body, setBody] = useState(entry?.text ?? "");
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (await change({ action: "save", id: entry?.id, title, text: body })) go({ page: "notes" });
      }}
    >
      <Field label={text("noteTitle")} value={title} maxLength={120} onChange={setTitle} />
      <TextArea label={text("noteText")} help={text("noteHelp")} rows={10} value={body} onChange={setBody} />
      <button
        type="button"
        className="sp-button"
        onClick={() => setBody(`${body}${body && !body.endsWith("\n") ? "\n" : ""}- [ ] `)}
      >
        <MdCheckBoxOutlineBlank />
        {text("noteBox")}
      </button>
      <SaveRow
        busy={busy}
        onDelete={
          entry &&
          (async () => {
            if (await change({ action: "delete", id: entry.id })) go({ page: "notes" });
          })
        }
      />
    </form>
  );
}
