import { mkdtempSync, rmSync } from "fs";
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
