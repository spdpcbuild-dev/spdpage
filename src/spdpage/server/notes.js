// Existing notes become one notebook each on read. Write the new structure only on an explicit edit.
import { randomBytes } from "crypto";
import { existsSync, readFileSync, rmSync } from "fs";
import { join } from "path";

import { noteColours } from "spdpage/note-colours";
import { DATA_DIR, readJson, writeAtomic } from "spdpage/server/store";
import { EditError } from "spdpage/server/yaml-text";

const FILE = join(DATA_DIR, "notes.json");
const IMAGES = join(DATA_DIR, "note-images");
const MAX_NOTES = 50;
const MAX_TITLE = 120;
const MAX_TEXT = 20_000;
const imageName = /^[a-f0-9]{24}\.jpg$/;
const validId = (id) => typeof id === "string" && /^[a-f0-9]{12}$/.test(id);
const newId = () => randomBytes(6).toString("hex");
export const boxPattern = /^(\s*(?:[-*]\s+)?\[)([ xX])(\]\s?)/;

const colourOf = (value) => (noteColours.includes(value) ? value : "");
const clean = (value, length) => (typeof value === "string" ? value.replace(/\r\n?/g, "\n").slice(0, length) : "");
const header = (item) => ({
  id: item.id,
  title: clean(item.title, MAX_TITLE),
  colour: colourOf(item.colour),
  revision: Number.isSafeInteger(item.revision) ? item.revision : 0,
});

export function readNotes() {
  const data = readJson(FILE);
  if (!data && existsSync(FILE)) throw new EditError("shape");
  const notes = (Array.isArray(data?.notes) ? data.notes : [])
    .filter((note) => validId(note?.id))
    .slice(0, MAX_NOTES)
    .map((note) => ({
      ...header(note),
      bookId: validId(note.bookId) ? note.bookId : note.id,
      text: clean(note.text, MAX_TEXT),
      images: Array.isArray(note.images)
        ? note.images.filter((name) => typeof name === "string" && imageName.test(name))
        : [],
    }));
  const books = Array.isArray(data?.books)
    ? data.books.filter((book) => validId(book?.id)).map(header)
    : notes.map(header);
  return { before: clean(data?.before, MAX_TITLE) || null, books, notes };
}

export function readNoteImage(name) {
  if (
    typeof name !== "string" ||
    !imageName.test(name) ||
    !readNotes().notes.some((item) => item.images.includes(name))
  )
    return null;
  try {
    return readFileSync(join(IMAGES, name));
  } catch {
    return null;
  }
}

// Only server-issued names already on this page or new canvas JPEGs are allowed.
function attachments(values, existing, pending) {
  if (values === undefined) return existing;
  if (!Array.isArray(values) || values.length > 3) throw new EditError("noteImage");
  return values.map((value) => {
    if (existing.includes(value)) return value;
    if (typeof value !== "string" || !value.startsWith("data:image/jpeg;base64,")) throw new EditError("noteImage");
    const bytes = Buffer.from(value.slice(23), "base64");
    if (
      bytes.length > 1024 * 1024 ||
      bytes.length < 20 ||
      bytes.readUIntBE(0, 3) !== 0xffd8ff ||
      bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
    )
      throw new EditError("noteImage");
    const name = randomBytes(12).toString("hex") + ".jpg";
    pending.set(name, bytes);
    return name;
  });
}

function write(data, pending = new Map(), previous = []) {
  const used = new Set(data.notes.flatMap((note) => note.images));
  try {
    for (const [name, bytes] of pending) writeAtomic(join(IMAGES, name), bytes, 0o600);
    writeAtomic(FILE, JSON.stringify(data, null, 2) + "\n");
  } catch (error) {
    for (const name of pending.keys()) rmSync(join(IMAGES, name), { force: true });
    throw error;
  }
  for (const name of previous) {
    if (!used.has(name)) rmSync(join(IMAGES, name), { force: true });
  }
  return data;
}

function checkRevision(item, change) {
  if (!item || (change.revision !== undefined && change.revision !== item.revision)) throw new EditError("changed");
}
function move(items, index, change) {
  let target = Math.max(0, index + (change.down ? 1 : -1));
  if (change.targetId !== undefined) {
    // A stale drag must never overwrite a concurrent reorder or cross notebooks.
    const bookId = items[index].bookId;
    const siblings = items.filter((item) => item.bookId === bookId);
    if (
      !Array.isArray(change.order) ||
      siblings.length !== change.order.length ||
      siblings.some((item, i) => item.id !== change.order[i])
    )
      throw new EditError("changed");
    target = items.findIndex((item) => item.id === change.targetId && item.bookId === bookId);
    if (target < 0) throw new EditError("changed");
  }
  const [item] = items.splice(index, 1);
  items.splice(target, 0, item);
}

export function changeNotes(change) {
  const data = readNotes();
  const at = data.notes.findIndex((note) => note.id === change?.id);
  const note = data.notes[at];
  if (change?.action === "place") return write({ ...data, before: clean(change.before, MAX_TITLE) || null });
  if (["saveBook", "deleteBook", "moveBook"].includes(change?.action)) {
    const index = data.books.findIndex((book) => book.id === change.id);
    const book = data.books[index];
    if (change.id || change.action !== "saveBook") checkRevision(book, change);
    if (change.action === "deleteBook") {
      if (data.notes.some((item) => item.bookId === book.id)) throw new EditError("changed");
      data.books.splice(index, 1);
    } else if (change.action === "moveBook") move(data.books, index, change);
    else {
      const title = clean(change.title, MAX_TITLE).trim();
      if (!title) throw new EditError("nothing");
      const colour = colourOf(change.colour);
      if (book) Object.assign(book, { title, colour, revision: book.revision + 1 });
      else if (data.books.length >= MAX_NOTES) throw new EditError("tooManyBooks");
      else data.books.push({ id: newId(), title, colour, revision: 0 });
    }
    return write(data);
  }
  if (change?.action === "save") {
    if (change.id) checkRevision(note, change);
    const pending = new Map();
    const previous = note?.images ?? [];
    const values = {
      title: clean(change.title, MAX_TITLE).trim(),
      text: clean(change.text, MAX_TEXT).trimEnd(),
      colour: colourOf(change.colour),
      images: attachments(change.images, previous, pending),
    };
    if (!values.title && !values.text && !values.images.length) throw new EditError("nothing");
    if (note) Object.assign(note, values, { revision: note.revision + 1 });
    else {
      if (data.notes.length >= MAX_NOTES) throw new EditError("tooManyNotes");
      const id = newId();
      if (!change.bookId) {
        // Older clients create a standalone note.
        if (data.books.length >= MAX_NOTES) throw new EditError("tooManyBooks");
        data.books.push({ id, title: values.title, colour: values.colour, revision: 0 });
      } else if (!data.books.some((book) => book.id === change.bookId)) throw new EditError("changed");
      data.notes.push({ id, bookId: change.bookId || id, ...values, revision: 0 });
    }
    return write(data, pending, previous);
  }
  checkRevision(note, change);
  if (change.action === "delete") {
    data.notes.splice(at, 1);
    return write(data, new Map(), note.images);
  }
  if (change.action === "move") move(data.notes, at, change);
  else if (change.action === "tick") {
    const lines = note.text.split("\n");
    if (lines[change.line] !== change.content || !boxPattern.test(change.content)) throw new EditError("changed");
    lines[change.line] = change.content.replace(boxPattern, (all, before, mark, after) =>
      [before, mark === " " ? "x" : " ", after].join(""),
    );
    note.text = lines.join("\n");
    note.revision += 1;
  } else throw new EditError("shape");
  return write(data);
}
