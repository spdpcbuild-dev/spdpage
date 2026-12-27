import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let folder;
let notes;

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-notes-"));
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  vi.resetModules();
  notes = await import("./notes");
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true, force: true });
});

describe("notes", () => {
  it("adds, changes, moves and deletes", () => {
    const [first] = notes.changeNotes({ action: "save", title: "One", text: "a" }).notes;
    const second = notes.changeNotes({ action: "save", title: "Two", text: "" }).notes[1];
    notes.changeNotes({ action: "save", id: first.id, title: "First", text: "b" });
    notes.changeNotes({ action: "move", id: first.id, down: true });
    expect(notes.readNotes().notes.map((note) => note.title)).toEqual(["Two", "First"]);
    notes.changeNotes({ action: "delete", id: second.id });
    expect(notes.changeNotes({ action: "place", before: "Media" })).toMatchObject({
      before: "Media",
      notes: [{ title: "First", text: "b" }],
    });
    expect(() => notes.changeNotes({ action: "save", title: " ", text: "" })).toThrow("nothing");
  });

  it("ticks a box, but not in a note changed meanwhile", () => {
    const [{ id }] = notes.changeNotes({ action: "save", title: "", text: "Buy:\n- [ ] disk\n[x] cable" }).notes;
    notes.changeNotes({ action: "tick", id, line: 1, content: "- [ ] disk" });
    notes.changeNotes({ action: "tick", id, line: 2, content: "[x] cable" });
    expect(notes.readNotes().notes[0].text).toBe("Buy:\n- [x] disk\n[ ] cable");
    expect(() => notes.changeNotes({ action: "tick", id, line: 1, content: "- [ ] disk" })).toThrow("changed");
    expect(() => notes.changeNotes({ action: "tick", id, line: 0, content: "Buy:" })).toThrow("changed");
  });
});

describe("notebooks", () => {
  it("opens each old note without rewriting it, then adds a page without changing other books", () => {
    const file = join(folder, "spdpage", "notes.json");
    mkdirSync(join(folder, "spdpage"), { recursive: true });
    const old = {
      before: "Media",
      notes: [
        { id: "abcd12345678", title: "Book", text: "[ ] shopping", colour: "blue" },
        { id: "123456abcdef", title: "", text: "no heading", colour: "yellow" },
      ],
    };
    writeFileSync(file, JSON.stringify(old));
    const { books } = notes.readNotes();
    expect(books).toMatchObject([
      { title: "Book", colour: "blue" },
      { title: "", colour: "yellow" },
    ]);
    expect(readFileSync(file, "utf8")).toBe(JSON.stringify(old));
    const add = notes.changeNotes({
      action: "save",
      bookId: books[0].id,
      title: "Another page",
      text: "more",
      colour: "red",
    });
    expect(add.notes.map((n) => n.bookId)).toEqual([books[0].id, books[1].id, books[0].id]);
    expect(add.notes.slice(0, 2)).toMatchObject(old.notes);
    expect(() => notes.changeNotes({ action: "deleteBook", id: books[0].id })).toThrow("changed");
    notes.changeNotes({ action: "moveBook", id: books[0].id, down: true });
    expect(notes.readNotes().books[0].id).toBe(books[1].id);
    expect(notes.readNotes().before).toBe("Media");
  });

  it("limits new notebook names without truncating existing long titles and records real page dates", () => {
    const file = join(folder, "spdpage", "notes.json");
    mkdirSync(join(folder, "spdpage"), { recursive: true });
    const old = { id: "abcd12345678", title: "A previously existing long notebook title", colour: "blue", revision: 0 };
    writeFileSync(file, JSON.stringify({ books: [old], notes: [{ ...old, bookId: old.id, text: "Legacy" }] }));
    expect(notes.readNotes().books[0].title).toBe(old.title);
    expect(notes.readNotes().notes[0]).not.toHaveProperty("createdAt");
    expect(() => notes.changeNotes({ action: "saveBook", title: "X".repeat(31) })).toThrow("bookNameLong");
    expect(notes.changeNotes({ action: "saveBook", id: old.id, title: old.title, colour: "red" }).books[0].title).toBe(
      old.title,
    );
    const fresh = notes.changeNotes({ action: "saveBook", title: "X".repeat(30) }).books.at(-1);
    const page = notes.changeNotes({ action: "save", bookId: fresh.id, title: "Page" }).notes.at(-1);
    expect(page.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(page.updatedAt).toBe(page.createdAt);
    expect(notes.changeNotes({ action: "save", id: page.id, title: "Changed" }).notes.at(-1).createdAt).toBe(
      page.createdAt,
    );
    expect(notes.readNotes().notes[0]).not.toHaveProperty("createdAt");
  });

  it("persists drops at any position and rejects stale or cross-book drops", () => {
    for (const title of ["A", "B", "C"]) notes.changeNotes({ action: "saveBook", title });
    const books = notes.readNotes().books.map((b) => b.id);
    const [a, b, c] = books;
    const moveBook = { action: "moveBook", id: c, order: books, targetId: a };
    notes.changeNotes(moveBook);
    expect(notes.readNotes().books.map((item) => item.id)).toEqual([c, a, b]);
    expect(() => notes.changeNotes(moveBook)).toThrow("changed");
    for (const [bookId, title] of [
      [a, "A1"],
      [b, "B1"],
      [a, "A2"],
      [a, "A3"],
    ])
      notes.changeNotes({ action: "save", bookId, title });
    const [one, foreign, two, three] = notes.readNotes().notes.map((item) => item.id);
    const move = { action: "move", id: one, order: [one, two, three], targetId: three };
    expect(() => notes.changeNotes({ ...move, targetId: foreign })).toThrow("changed");
    notes.changeNotes(move);
    expect(() => notes.changeNotes(move)).toThrow("changed");
    expect(
      notes
        .readNotes()
        .notes.filter((item) => item.bookId === a)
        .map((item) => item.title),
    ).toEqual(["A2", "A3", "A1"]);
    expect(
      notes
        .readNotes()
        .notes.filter((item) => item.bookId === b)
        .map((item) => item.title),
    ).toEqual(["B1"]);
  });

  it("protects new edits, including ticks and titles, from another tab", () => {
    const [book] = notes.changeNotes({ action: "saveBook", title: "Start" }).books;
    notes.changeNotes({ action: "saveBook", id: book.id, title: "Now", revision: 0 });
    expect(() => notes.changeNotes({ action: "saveBook", id: book.id, title: "Old", revision: 0 })).toThrow("changed");
    const [page] = notes.changeNotes({ action: "save", bookId: book.id, text: "[ ] a" }).notes;
    notes.changeNotes({ action: "tick", id: page.id, line: 0, content: "[ ] a", revision: 0 });
    expect(() => notes.changeNotes({ action: "save", id: page.id, text: "oops", revision: 0 })).toThrow("changed");
    expect(notes.readNotes().notes[0].text).toBe("[x] a");
    notes.changeNotes({ action: "delete", id: page.id, revision: 1 });
    notes.changeNotes({ action: "deleteBook", id: book.id, revision: 1 });
    expect(() => notes.changeNotes({ action: "save", bookId: book.id, title: "new" })).toThrow("changed");
  });

  it("saves screenshots outside the list and restores them with the backup", async () => {
    const image = Buffer.from(
      "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAABAAEDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAGCf/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AD3VTB3/2Q==",
      "base64",
    );
    const uri = "data:image/jpeg;base64," + image.toString("base64");
    const {
      notes: [page],
    } = notes.changeNotes({ action: "save", images: [uri] });
    const [name] = page.images;
    expect(name).toMatch(/^[a-f0-9]{24}\.jpg$/);
    expect(notes.readNoteImage(name)).toEqual(image);
    expect(notes.readNoteImage("../notes.json")).toBeNull();
    const backup = await import("./backup");
    const archive = await backup.createBackup(null);
    notes.changeNotes({ action: "save", id: page.id, text: "Updated" });
    expect(notes.readNoteImage(name)).toEqual(image);
    notes.changeNotes({ action: "delete", id: page.id });
    expect(notes.readNoteImage(name)).toBeNull();
    await backup.restoreBackup(archive, { write: true });
    expect(notes.readNoteImage(name)).toEqual(image);
    notes.changeNotes({ action: "save", id: page.id, text: "No image", images: [] });
    expect(notes.readNoteImage(name)).toBeNull();
  });

  it("refuses other file types, too many images and unowned references", () => {
    for (const images of [
      ["data:image/svg+xml;base64,QQ=="],
      ["data:image/jpeg;base64,QQ=="],
      ["../file"],
      ["0".repeat(24) + ".jpg"],
      ["a", "b", "c", "d"],
    ]) {
      expect(() => notes.changeNotes({ action: "save", images })).toThrow("noteImage");
    }
    expect(notes.readNotes().notes).toEqual([]);
  });
});

describe("SPDnote PIN access", () => {
  it("filters all protected pages, never serializes PIN hashes, revokes sessions and checks each write", () => {
    const [book] = notes.changeNotes({ action: "saveBook", title: "Protected", colour: "green" }).books;
    const [note] = notes.changeNotes({ action: "save", bookId: book.id, title: "Secret", text: "Private" }).notes;
    const result = notes.changeNotes({ action: "setPin", id: book.id, revision: 0, next: "1234", minutes: 1 });
    expect(result.notes).toEqual([]);
    expect(result.books[0]).toMatchObject({ protected: true, minutes: 1 });
    expect(JSON.stringify(result)).not.toContain("hash");
    expect(readFileSync(join(folder, "spdpage", "notes.json"), "utf8")).not.toContain('"1234"');
    for (const change of [
      { action: "save", id: note.id, title: "Changed" },
      { action: "save", bookId: book.id, title: "New" },
      { action: "delete", id: note.id },
      { action: "move", id: note.id },
      { action: "tick", id: note.id, line: 0, content: "Private" },
      { action: "saveBook", id: book.id, title: "Rename" },
    ])
      expect(() => notes.changeNotes(change)).toThrow("pinLocked");
    expect(() => notes.notebookSession({ action: "unlockBook", id: book.id, pin: "1111" })).toThrow("pinWrong");
    const { token } = notes.notebookSession({ action: "unlockBook", id: book.id, pin: "1234" });
    expect(notes.readNotes(token).notes[0]).toMatchObject({ title: "Secret", text: "Private" });
    expect(notes.readNotes().notes).toEqual([]);
    const changed = notes.changeNotes({ action: "saveBook", id: book.id, title: "Protected", colour: "orange" }, token);
    expect(changed.notes[0].colour).toBe("orange");
    expect(() => notes.changeNotes({ action: "setPin", id: book.id, pin: "9999", next: "" }, token)).toThrow(
      "pinWrong",
    );
    notes.changeNotes({ action: "setPin", id: book.id, pin: "1234", next: "123456" }, token);
    expect(notes.readNotes(token).notes).toEqual([]);
    const next = notes.notebookSession({ action: "unlockBook", id: book.id, pin: "123456" });
    notes.notebookSession({ action: "lockBook" }, next.token);
    expect(notes.readNotes(next.token).notes).toEqual([]);
    notes.changeNotes({ action: "setPin", id: book.id, pin: "123456", next: "" });
    expect(notes.readNotes().notes[0].title).toBe("Secret");
  });

  it("rate limits attempts and expires idle sessions separately", () => {
    vi.useFakeTimers();
    try {
      const [book] = notes.changeNotes({ action: "saveBook", title: "Private" }).books;
      notes.changeNotes({ action: "save", bookId: book.id, title: "Hidden" });
      notes.changeNotes({ action: "setPin", id: book.id, next: "1234", minutes: 1 });
      for (let i = 0; i < 5; i++)
        expect(() => notes.notebookSession({ action: "unlockBook", id: book.id, pin: "9999" })).toThrow("pinWrong");
      expect(() => notes.notebookSession({ action: "unlockBook", id: book.id, pin: "1234" })).toThrow("pinWait");
      vi.advanceTimersByTime(60_001);
      const { token } = notes.notebookSession({ action: "unlockBook", id: book.id, pin: "1234" });
      vi.advanceTimersByTime(45_000);
      notes.notebookSession({ action: "touchBook", id: book.id }, token);
      vi.advanceTimersByTime(45_000);
      expect(notes.readNotes(token).notes).toHaveLength(1);
      vi.advanceTimersByTime(15_001);
      expect(notes.readNotes(token).notes).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not grant a token access to another book's attachments", () => {
    const uri =
      "data:image/jpeg;base64," + Buffer.from([255, 216, 255, ...Array(20).fill(0), 255, 217]).toString("base64");
    const first = notes.changeNotes({ action: "save", title: "One", images: [uri] });
    const second = notes.changeNotes({ action: "save", title: "Two", images: [uri] });
    const [a, b] = second.books;
    const [imageA, imageB] = second.notes.map((note) => note.images[0]);
    notes.changeNotes({ action: "setPin", id: a.id, next: "1234" });
    notes.changeNotes({ action: "setPin", id: b.id, next: "2345" });
    const { token } = notes.notebookSession({ action: "unlockBook", id: a.id, pin: "1234" });
    expect(notes.readNotes(token).notes.map((note) => note.id)).toEqual([first.notes[0].id]);
    expect(notes.readNoteImage(imageA)).toBeNull();
    expect(notes.readNoteImage(imageA, token)).toBeTruthy();
    expect(notes.readNoteImage(imageB, token)).toBeNull();
  });
});
