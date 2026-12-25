import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  MdAdd,
  MdArrowDownward,
  MdArrowUpward,
  MdCheckBox,
  MdEdit,
  MdFormatBold,
  MdFormatListBulleted,
  MdLink,
  MdTitle,
} from "react-icons/md";
import useSWR, { useSWRConfig } from "swr";

import { request } from "../context";
import { displayOrder, useEditor } from "../editor-context";
import { noteColours } from "../note-colours";
import useText from "../text";

import { Field, SaveRow, Select } from "./fields";
import NoteText, { toggled } from "./note-text";

const url = "/api/spdpage/notes";
const post = (body) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const useNotes = () => useSWR(url, { refreshInterval: 60_000 }).data;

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
        <article key={note.id} data-colour={note.colour || undefined}>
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
          <NoteText onTick={(line, content) => tick(note.id, line, content)}>{note.text}</NoteText>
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

// What was typed but not saved waits here, so closing the editor by accident loses nothing.
const drafts = new Map();

const tools = [
  ["noteHeading", MdTitle],
  ["noteBold", MdFormatBold],
  ["noteList", MdFormatListBulleted],
  ["noteBox", MdCheckBox],
  ["noteLink", MdLink],
];
const listStart = /^(\s*(?:[-*]\s+)?(?:\[[ xX]\]\s?)?)(.*)$/;

export function NoteForm() {
  const text = useText();
  const id = useId();
  const { view, go, busy } = useEditor();
  const change = useChange();
  const { entry } = view;
  const key = entry?.id ?? "new";
  const kept = drafts.get(key);
  const [title, setTitle] = useState(kept?.title ?? entry?.title ?? "");
  const [body, setBody] = useState(kept?.body ?? entry?.text ?? "");
  const [colour, setColour] = useState(kept?.colour ?? entry?.colour ?? "");
  const [side, setSide] = useState("write"); // on a phone only one of the two fits
  const area = useRef(null);
  const caret = useRef(null); // where the pointer goes after a button changed the text
  const keep = (values) => drafts.set(key, { title, body, colour, ...values });

  useLayoutEffect(() => {
    if (!caret.current) return;
    area.current?.focus();
    area.current?.setSelectionRange(...caret.current);
    caret.current = null;
  }, [body]);

  const write = (next, from, to = from) => {
    if (from !== undefined) caret.current = [from, to];
    setBody(next);
    keep({ body: next });
  };
  // Puts a sign before every chosen line, or takes it away when all have it.
  const mark = (sign) => {
    const { selectionStart: start, selectionEnd: end } = area.current;
    const first = body.lastIndexOf("\n", start - 1) + 1;
    const last = body.indexOf("\n", end) < 0 ? body.length : body.indexOf("\n", end);
    const lines = body.slice(first, last).split("\n");
    const all = lines.every((line) => line.startsWith(sign));
    const plain = (line) => line.replace(/^(#{1,3}\s+|[-*]\s+\[[ xX]\]\s?|[-*]\s+)/, "");
    const next = lines.map((line) => (all ? line.slice(sign.length) : sign + plain(line))).join("\n");
    write(body.slice(0, first) + next + body.slice(last), first + next.length);
  };
  const wrap = (before, after, empty) => {
    const { selectionStart: start, selectionEnd: end } = area.current;
    const inside = body.slice(start, end) || empty;
    write(
      body.slice(0, start) + before + inside + after + body.slice(end),
      start + before.length,
      start + before.length + inside.length,
    );
  };
  const link = () => {
    const { selectionStart: start, selectionEnd: end } = area.current;
    const chosen = body.slice(start, end);
    const words = chosen || text("noteLinkWord");
    const at = start + words.length + 3;
    write(`${body.slice(0, start)}[${words}](https://)${body.slice(end)}`, at, at + 8);
  };
  const press = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") {
      event.preventDefault();
      wrap("**", "**", text("noteText"));
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.form.requestSubmit();
      return;
    }
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    // The next line of a list begins by itself; Enter on an empty one ends the list.
    const { selectionStart: start, selectionEnd: end } = area.current;
    if (start !== end) return;
    const first = body.lastIndexOf("\n", start - 1) + 1;
    const [, sign, rest] = listStart.exec(body.slice(first, start)) ?? [];
    if (!sign?.trim()) return;
    event.preventDefault();
    if (!rest.trim()) write(body.slice(0, first) + body.slice(start), first);
    else {
      const next = `\n${sign.replace(/\[[xX]\]/, "[ ]")}`;
      write(body.slice(0, start) + next + body.slice(start), start + next.length);
    }
  };
  const use = (tool) => {
    if (tool === "noteBold") wrap("**", "**", text("noteText"));
    else if (tool === "noteLink") link();
    else mark({ noteHeading: "## ", noteList: "- ", noteBox: "- [ ] " }[tool]);
  };

  return (
    <form
      className="sp-note-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (await change({ action: "save", id: entry?.id, title, text: body, colour })) {
          drafts.delete(key);
          go({ page: "notes" });
        }
      }}
    >
      <Field
        label={text("noteTitle")}
        value={title}
        maxLength={120}
        onChange={(next) => {
          setTitle(next);
          keep({ title: next });
        }}
      />
      <div className="sp-note-tools">
        <span role="toolbar" aria-label={text("noteText")}>
          {tools.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              className="sp-button sp-square"
              title={text(label)}
              aria-label={text(label)}
              disabled={side !== "write"}
              onClick={() => use(label)}
            >
              <Icon />
            </button>
          ))}
        </span>
        <span role="group" aria-label={text("noteColour")}>
          {["", ...noteColours].map((name) => (
            <button
              key={name}
              type="button"
              className="sp-note-colour"
              data-colour={name || undefined}
              title={text(`colour_${name || "none"}`)}
              aria-label={text(`colour_${name || "none"}`)}
              aria-pressed={colour === name}
              onClick={() => {
                setColour(name);
                keep({ colour: name });
              }}
            />
          ))}
        </span>
        <span className="sp-segments sp-note-sides">
          {["write", "look"].map((name) => (
            <button key={name} type="button" aria-pressed={side === name} onClick={() => setSide(name)}>
              {text(`note_${name}`)}
            </button>
          ))}
        </span>
      </div>
      <div className="sp-note-both" data-side={side}>
        <div className="sp-field">
          <label htmlFor={id}>{text("noteText")}</label>
          <textarea
            id={id}
            ref={area}
            value={body}
            spellCheck
            onKeyDown={press}
            onChange={(event) => write(event.target.value)}
          />
        </div>
        <div className="sp-field">
          <b>{text("note_look")}</b>
          <div className="sp-notes">
            <article data-colour={colour || undefined}>
              {title && (
                <h3>
                  <span>{title}</span>
                </h3>
              )}
              <NoteText
                onTick={(line, content) =>
                  write(
                    body
                      .split("\n")
                      .map((item, index) => (index === line ? toggled(content) : item))
                      .join("\n"),
                  )
                }
              >
                {body}
              </NoteText>
            </article>
          </div>
        </div>
      </div>
      <p className="sp-hint">{text("noteHelp")}</p>
      {kept && (
        <button
          type="button"
          className="sp-button"
          onClick={() => {
            drafts.delete(key);
            setTitle(entry?.title ?? "");
            setBody(entry?.text ?? "");
            setColour(entry?.colour ?? "");
          }}
        >
          {text("noteForget")}
        </button>
      )}
      <SaveRow
        busy={busy}
        onDelete={
          entry &&
          (async () => {
            if (await change({ action: "delete", id: entry.id })) {
              drafts.delete(key);
              go({ page: "notes" });
            }
          })
        }
      />
    </form>
  );
}
