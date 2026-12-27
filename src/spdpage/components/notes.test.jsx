// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { EditorContext } from "../editor-context";

import { NoteList, Notes, useNotes } from "./notes";

const url = "/api/spdpage/notes";
const book = { id: "aabbcc112233", title: "Work", colour: "red", revision: 0 };
const note = {
  id: "ccdd11223344",
  bookId: book.id,
  title: "Page one",
  text: "Confidential example",
  images: [],
  revision: 0,
};
const data = { books: [book], notes: [note], before: null };
function Tiles() {
  const values = useNotes();
  return <Notes {...values} />;
}
function show(access = "open", settings = false, initial = data) {
  const editor = {
    start: vi.fn(),
    go: vi.fn(),
    send: vi.fn().mockResolvedValue({ books: [book], notes: [] }),
    data: { services: [], bookmarks: [], order: [] },
  };
  const fetcher = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => initial });
  vi.stubGlobal("fetch", fetcher);
  render(
    <AppearanceContext.Provider value={{ access, loadAccess: vi.fn() }}>
      <EditorContext.Provider value={editor}>
        <SWRConfig
          value={{ provider: () => new Map(), fallback: { [url]: settings ? { notes: [], books: [] } : initial } }}
        >
          {settings ? <NoteList /> : <Tiles />}
        </SWRConfig>
      </EditorContext.Provider>
    </AppearanceContext.Provider>,
  );
  return { editor, fetcher };
}
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("notebooks", () => {
  it("creates the first notebook in Settings, then leaves just the placement controls", async () => {
    const { editor } = show("open", true);
    fireEvent.change(screen.getByLabelText("Notebook title"), { target: { value: "Work" } });
    click("Add a notebook");
    expect(await screen.findByText("Work")).toBeTruthy();
    expect(screen.queryByLabelText("Notebook title")).toBeNull();
    expect(editor.start).not.toHaveBeenCalled();
  });

  it("opens a three-panel editor immediately, resizes, maximizes, and preserves window geometry", async () => {
    vi.stubGlobal("PointerEvent", MouseEvent);
    vi.stubGlobal("innerWidth", 1400);
    vi.stubGlobal("innerHeight", 1000);
    const { editor } = show();
    expect(screen.queryByText(note.title)).toBeNull();
    click("Work");
    const dialog = screen.getByRole("dialog", { name: "SPDnote" });
    expect(within(dialog).getByRole("navigation", { name: "Notebooks" })).toBeTruthy();
    expect(within(dialog).getByRole("navigation", { name: "Notes" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Text" })).toHaveValue(note.text);
    const target = dialog.querySelector('[data-edge="rb"]');
    fireEvent.pointerDown(target, { button: 0, clientX: 500, clientY: 180 });
    fireEvent.pointerMove(window, { clientX: 390, clientY: 100 });
    fireEvent.pointerUp(window);
    expect(dialog.style.getPropertyValue("--sp-panel-w")).toBe("850px");
    click("Maximize");
    expect(dialog.dataset.maximized).toBe("true");
    click("Restore window");
    expect(dialog.dataset.maximized).toBe("false");
    click("Close");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    click("Work");
    expect(screen.getByRole("dialog").style.getPropertyValue("--sp-panel-w")).toBe("850px");
    expect(editor.start).not.toHaveBeenCalled();
  });

  it("autosaves directly and retains the editor", async () => {
    const { fetcher } = show();
    click("Work");
    const input = screen.getByRole("textbox", { name: "Text" });
    const next = { ...data, notes: [{ ...note, text: "Updated", revision: 1 }] };
    fetcher.mockResolvedValueOnce({ ok: true, status: 200, json: async () => next });
    fireEvent.change(input, { target: { value: "Updated" } });
    await waitFor(() => expect(fetcher).toHaveBeenCalled(), { timeout: 2000 });
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({
      action: "save",
      id: note.id,
      text: "Updated",
      revision: 0,
    });
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Saved"));
    expect(screen.getByRole("textbox", { name: "Text" })).toHaveValue("Updated");
  });

  it("flushes a draft before switching notebooks or closing", async () => {
    const other = { ...book, id: "222222222222", title: "Personal" };
    const next = { ...data, books: [book, other], notes: [{ ...note, text: "Draft", revision: 1 }] };
    const { fetcher } = show("open", false, { ...data, books: [book, other] });
    click("Work");
    fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "Draft" } });
    fetcher.mockResolvedValueOnce({ ok: true, status: 200, json: async () => next });
    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Notebooks" })).getByRole("button", { name: "Personal" }),
    );
    await waitFor(() => expect(screen.queryByRole("textbox", { name: "Text" })).toBeNull());
    expect(JSON.parse(fetcher.mock.calls[0][1].body).text).toBe("Draft");
    click("Close");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("retains a failed draft and refuses to close until saved or discarded", async () => {
    const { fetcher } = show();
    click("Work");
    fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "Failed draft" } });
    fetcher.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ error: "write" }) });
    click("Close");
    await waitFor(() => expect(screen.getAllByRole("alert").length).toBeGreaterThan(0));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Text" })).toHaveValue("Failed draft");
    click("Drop the unsaved changes");
    click("Close");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("preserves checklist formatting, screenshot paste and explicit save", async () => {
    const { fetcher } = show();
    click("Work");
    const area = screen.getByRole("textbox", { name: "Text" });
    fireEvent.change(area, { target: { value: "Milk\nBread" } });
    area.select();
    click("Checklist");
    fireEvent.click(screen.getByRole("switch", { name: "Milk" }));
    expect(screen.getByRole("switch", { name: "Milk" }).parentElement).toHaveAttribute("data-done", "true");
    const line = screen.getByDisplayValue("Bread");
    line.focus();
    line.setSelectionRange(5, 5);
    fireEvent.keyDown(line, { key: "Enter" });
    fireEvent.change(screen.getByRole("textbox", { name: "Checklist 3" }), { target: { value: "Apples" } });
    const image = "data:image/jpeg;base64,example";
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width: 200, height: 100, close: vi.fn() }));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ fillRect: vi.fn(), drawImage: vi.fn() });
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(image);
    fireEvent.paste(screen.getByRole("textbox", { name: "Checklist 3" }), {
      clipboardData: { files: [new File(["pixels"], "shot.png", { type: "image/png" })] },
    });
    expect(await screen.findByAltText("Screenshot 1")).toHaveAttribute("src", image);
    fetcher.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        ...data,
        notes: [{ ...note, text: "- [x] Milk\n- [ ] Bread\n- [ ] Apples", images: ["123.jpg"], revision: 1 }],
      }),
    });
    click("Save");
    await waitFor(() => expect(fetcher).toHaveBeenCalled());
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({
      text: "- [x] Milk\n- [ ] Bread\n- [ ] Apples",
      images: [image],
    });
  });

  it("does not disclose protected titles or content until unlocking, and clears on close", async () => {
    const locked = { ...book, protected: true, minutes: 5 };
    const { fetcher } = show("open", false, { ...data, books: [locked], notes: [] });
    fireEvent.click(screen.getByRole("button", { name: /Work/ }));
    expect(screen.queryByText(note.title)).toBeNull();
    expect(screen.queryByDisplayValue(note.text)).toBeNull();
    fireEvent.change(screen.getByLabelText("Current PIN"), { target: { value: "1234" } });
    fetcher.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ ...data, books: [locked], token: "secret", expires: Date.now() + 300_000 }),
    });
    click("Unlock");
    expect(await screen.findByDisplayValue(note.text)).toBeTruthy();
    click("Close");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fetcher.mock.calls.some(([, options]) => JSON.parse(options.body).action === "lockBook")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /Work/ }));
    expect(screen.queryByText(note.title)).toBeNull();
    expect(screen.getByLabelText("Current PIN")).toBeTruthy();
  });

  it("supports adding a book and a note, inherited colour, search and page deletion", async () => {
    const { fetcher } = show();
    const nextBook = { id: "111111111111", title: "Personal", colour: "green", revision: 0 };
    const nextPage = {
      id: "222222222222",
      bookId: nextBook.id,
      title: "Note",
      text: "",
      revision: 0,
      images: [],
      colour: "green",
    };
    const next = { ...data, books: [book, nextBook] };
    click("Add a notebook");
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText("Notebook title"), { target: { value: nextBook.title } });
    fireEvent.click(dialog.getByRole("button", { name: "Green" }));
    fetcher.mockResolvedValueOnce({ ok: true, status: 200, json: async () => next });
    fireEvent.submit(dialog.getByLabelText("Notebook title").closest("form"));
    await waitFor(() => expect(dialog.getByRole("button", { name: "Add a note" })).toBeTruthy());
    fetcher.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...next, notes: [note, nextPage] }) });
    click("Add a note");
    await waitFor(() => expect(dialog.getByRole("textbox", { name: "Title" })).toHaveValue("Note"));
    expect(dialog.getByRole("article").querySelector("form")).toHaveAttribute("data-colour", "green");
    fireEvent.change(dialog.getByRole("searchbox"), { target: { value: "nonexistent" } });
    expect(
      within(dialog.getByRole("navigation", { name: "Notes" })).queryByRole("button", { name: "Note" }),
    ).toBeNull();
    click("Delete");
    expect(fetcher).toHaveBeenCalledTimes(2);
    fetcher.mockResolvedValueOnce({ ok: true, status: 200, json: async () => next });
    click("Really delete?");
    await waitFor(() => expect(dialog.queryByRole("textbox", { name: "Title" })).toBeNull());
  });

  it("reorders page and notebook tabs without changing the open note", async () => {
    const other = { ...book, id: "222222222222", title: "Personal" };
    const second = { ...note, id: "333333333333", title: "Page two", text: "Other page" };
    const initial = { books: [book, other], notes: [note, second] };
    const { fetcher } = show("open", false, initial);
    click("Work");
    const drag = (scope, from, to, result) => {
      const first = scope.getByRole("button", { name: from });
      const last = scope.getByRole("button", { name: to });
      const dataTransfer = { setData: vi.fn() };
      fetcher.mockResolvedValueOnce({ ok: true, status: 200, json: async () => result });
      fireEvent.dragStart(first, { dataTransfer });
      fireEvent.dragOver(last, { dataTransfer });
      expect(last.dataset.destination).toBe("true");
      fireEvent.drop(last, { dataTransfer });
    };
    const left = within(screen.getByRole("navigation", { name: "Notebooks" }));
    drag(left, "Work", "Personal", { ...initial, books: [other, book] });
    await waitFor(() => expect(left.getAllByRole("button")[0]).toHaveTextContent("Personal"));
    const right = within(screen.getByRole("navigation", { name: "Notes" }));
    drag(right, "Page one", "Page two", { books: [other, book], notes: [second, note] });
    await waitFor(() => expect(right.getAllByRole("button")[1]).toHaveTextContent("Page two"));
    expect(screen.getByRole("textbox", { name: "Text" })).toHaveValue(note.text);
  });

  it("keeps read-only access and mobile navigation independent from dashboard editing", async () => {
    vi.stubGlobal("innerWidth", 390);
    const { editor } = show("locked");
    click("Work");
    expect(screen.getByRole("dialog").querySelector(".sp-stretch")).toBeNull();
    expect(screen.queryByText(note.text)).toBeNull();
    click("Page one");
    expect(await screen.findByText(note.text)).toBeTruthy();
    click("Edit");
    expect(await screen.findByRole("button", { name: "Unlock" })).toBeTruthy();
    expect(editor.start).not.toHaveBeenCalled();
  });

  it("uses one mobile screen at a time, saves on back, and opens recent notes directly", async () => {
    vi.stubGlobal("innerWidth", 390);
    const { fetcher } = show();
    click("Work");
    const dialog = within(screen.getByRole("dialog"));
    expect(screen.getByRole("dialog")).toHaveAttribute("data-pane", "pages");
    expect(dialog.queryByRole("textbox", { name: "Text" })).toBeNull();
    click("Page one");
    const input = await dialog.findByRole("textbox", { name: "Text" });
    fireEvent.focus(input);
    expect(input.closest("form")).toHaveAttribute("data-writing", "true");
    fireEvent.change(input, { target: { value: "Updated from phone" } });
    fetcher.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ ...data, notes: [{ ...note, revision: 1, text: "Updated from phone" }] }),
    });
    click("Back");
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveAttribute("data-pane", "pages"));
    expect(JSON.parse(fetcher.mock.calls[0][1].body).text).toBe("Updated from phone");
    click("Back");
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveAttribute("data-pane", "home"));
    click("Recent notes");
    expect(dialog.getByText("Updated from phone")).toBeTruthy();
    fireEvent.click(dialog.getByRole("button", { name: /Page one.*Work/ }));
    expect(await dialog.findByDisplayValue("Updated from phone")).toBeTruthy();
  });

  it("keeps locked pages out of recent notes even when old history refers to them", async () => {
    vi.stubGlobal("innerWidth", 390);
    const other = { ...book, id: "222222222222", title: "Protected", protected: true, minutes: 5 };
    const hidden = { ...note, id: "333333333333", title: "Secret title", bookId: other.id };
    localStorage.setItem("spdnote-public-recent", JSON.stringify([hidden.id, note.id]));
    show("open", false, { ...data, books: [book, other], notes: [note, hidden] });
    click("Work");
    click("Back");
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveAttribute("data-pane", "home"));
    click("Recent notes");
    expect(screen.queryByText("Secret title")).toBeNull();
    expect(JSON.parse(localStorage.getItem("spdnote-public-recent"))).toEqual([note.id]);
  });

  it("marks the additional mobile dashboard tiles after the tenth and toggles expansion", () => {
    const books = Array.from({ length: 12 }, (_, i) => ({
      ...book,
      id: String(i).padStart(12, "0"),
      title: "Notebook " + i,
    }));
    show("open", false, { ...data, books });
    const grid = document.querySelector(".sp-book-grid");
    expect(grid.querySelectorAll(".sp-book-tile")).toHaveLength(12);
    expect(grid.querySelectorAll("[data-over-limit]")).toHaveLength(2);
    expect(grid.nextElementSibling).toHaveClass("sp-book-add");
    click("Show more notebooks (2)");
    expect(grid).toHaveAttribute("data-expanded", "true");
    click("Show fewer");
    expect(grid).not.toHaveAttribute("data-expanded");
  });
});
