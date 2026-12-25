// Notes on the page, in config/spdpage/notes.json. Every change is one small step, so two open browsers
// do not overwrite each other's notes.
import { randomBytes } from "crypto";
import { join } from "path";

import { noteColours } from "spdpage/note-colours";
import { DATA_DIR, readJson, writeAtomic } from "spdpage/server/store";
import { EditError } from "spdpage/server/yaml-text";

const FILE = join(DATA_DIR, "notes.json");
const MAX_NOTES = 50;
const MAX_TITLE = 120;
const MAX_TEXT = 20_000;
export const boxPattern = /^(\s*(?:[-*]\s+)?\[)([ xX])(\]\s?)/;

const colourOf = (value) => (noteColours.includes(value) ? value : "");
const clean = (value, length) => (typeof value === "string" ? value.replace(/\r\n?/g, "\n").slice(0, length) : "");

export function readNotes() {
  const data = readJson(FILE);
  const notes = Array.isArray(data?.notes) ? data.notes : [];
  return {
    before: clean(data?.before, MAX_TITLE) || null, // the section they stand before; none means the end
    notes: notes
      .filter((note) => /^[a-f0-9]{12}$/.test(note?.id))
      .slice(0, MAX_NOTES)
      .map((note) => ({
        id: note.id,
        title: clean(note.title, MAX_TITLE),
        text: clean(note.text, MAX_TEXT),
        colour: colourOf(note.colour),
      })),
  };
}

function write(data) {
  writeAtomic(FILE, `${JSON.stringify(data, null, 2)}\n`);
  return data;
}

export function changeNotes(change) {
  const data = readNotes();
  const at = data.notes.findIndex((note) => note.id === change?.id);
  const note = data.notes[at];
  if (change?.action === "place") {
    return write({ ...data, before: clean(change.before, MAX_TITLE) || null });
  }
  if (change?.action === "save") {
    const values = {
      title: clean(change.title, MAX_TITLE).trim(),
      text: clean(change.text, MAX_TEXT).trimEnd(),
      colour: colourOf(change.colour),
    };
    if (!values.title && !values.text) throw new EditError("nothing");
    if (note) Object.assign(note, values);
    else if (change.id) throw new EditError("changed");
    else if (data.notes.length >= MAX_NOTES) throw new EditError("tooManyNotes");
    else data.notes.push({ id: randomBytes(6).toString("hex"), ...values });
    return write(data);
  }
  if (!note) throw new EditError("changed");
  if (change.action === "delete") data.notes.splice(at, 1);
  else if (change.action === "move") {
    data.notes.splice(at, 1);
    data.notes.splice(Math.max(0, at + (change.down ? 1 : -1)), 0, note);
  } else if (change.action === "tick") {
    const lines = note.text.split("\n");
    // The line itself comes along: someone may have edited the note in the meantime.
    if (lines[change.line] !== change.content || !boxPattern.test(change.content)) throw new EditError("changed");
    lines[change.line] = change.content.replace(boxPattern, (all, before, mark, after) =>
      [before, mark === " " ? "x" : " ", after].join(""),
    );
    note.text = lines.join("\n");
  } else throw new EditError("shape");
  return write(data);
}
