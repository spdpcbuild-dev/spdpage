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

  it("opens just the notebook, resizes the window, edits a page and pastes a screenshot", async () => {
    vi.stubGlobal("PointerEvent", MouseEvent);
    vi.stubGlobal("innerWidth", 1400);
    vi.stubGlobal("innerHeight", 1000);
    const { editor, fetcher } = show();
    expect(screen.queryByText(note.text)).toBeNull();
    expect(screen.queryByText(note.title)).toBeNull();
    click("Work");
    const dialog = screen.getByRole("dialog", { name: "Work" });
    expect(within(dialog).getByText(note.text)).toBeTruthy();
    const drag = (target, x, y) => {
      fireEvent.pointerDown(target, { button: 0, clientX: 500, clientY: 180 });
      fireEvent.pointerMove(window, { clientX: 500 + x, clientY: 180 + y });
      fireEvent.pointerUp(window);
    };
    drag(dialog.querySelector('[data-edge="rb"]'), -110, -80);
    expect(dialog.style.getPropertyValue("--sp-panel-w")).toBe("850px");
    expect(dialog.style.getPropertyValue("--sp-panel-h")).toBe("650px");
    click("Close");
    click("Work");
    expect(screen.getByRole("dialog").style.getPropertyValue("--sp-panel-w")).toBe("850px");
    const page = screen.getByRole("article");
    click("Edit");
    expect(screen.getByRole("article")).toBe(page);
    expect(screen.getByRole("dialog").style.getPropertyValue("--sp-panel-w")).toBe("850px");
    expect(screen.queryByText("Preview")).toBeNull();
    expect(screen.queryByText("Write")).toBeNull();
    expect(screen.getByLabelText("Text", { selector: "textarea" })).toHaveFocus();
    click("Blue");
    expect(page.querySelector("form")).toHaveAttribute("data-colour", "blue");
    const area = screen.getByLabelText("Text", { selector: "textarea" });
    fireEvent.change(area, { target: { value: "Updated" } });
    const image = "data:image/jpeg;base64,example";
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width: 200, height: 100, close: vi.fn() }));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ fillRect: vi.fn(), drawImage: vi.fn() });
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(image);
    fireEvent.paste(area, { clipboardData: { files: [new File(["pixels"], "shot.png", { type: "image/png" })] } });
    expect(await screen.findByAltText("Screenshot 1")).toHaveAttribute("src", image);
    for (const button of within(screen.getByRole("dialog")).getAllByRole("button")) {
      expect(button.title.trim()).not.toBe("");
    }
    click("Save");
    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toBe(url);
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({
      action: "save",
      id: note.id,
      bookId: book.id,
      text: "Updated",
      images: [image],
      colour: "blue",
    });
    expect(editor.start).not.toHaveBeenCalled();
    expect(editor.go).not.toHaveBeenCalled();
    expect(editor.send).not.toHaveBeenCalled();
  });

  it("keeps actions on the same page in the smallest desktop window, including discard and delete confirmation", () => {
    vi.stubGlobal("innerWidth", 1200);
    localStorage.setItem(
      "spdpage-notebook-window",
      JSON.stringify({ width: 320, height: 200, top: 10, left: 10, floating: true }),
    );
    const { fetcher } = show();
    click("Work");
    const dialog = screen.getByRole("dialog");
    expect(dialog.style.getPropertyValue("--sp-panel-h")).toBe("340px");
    click("Edit");
    const area = screen.getByRole("textbox", { name: "Text" });
    fireEvent.change(area, { target: { value: "A long note\n".repeat(900) } });
    area.setSelectionRange(0, 1);
    click("Bold");
    expect(area.value.startsWith("**A** long note")).toBe(true);
    click("Drop the unsaved changes");
    expect(area).toHaveValue(note.text);
    click("Delete");
    expect(screen.getByRole("button", { name: "Really delete?" })).toHaveAttribute("title", "Really delete?");
    click("Cancel");
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("edits directly on a phone without a preview switch", () => {
    vi.stubGlobal("innerWidth", 390);
    show();
    click("Work");
    click("Edit");
    expect(screen.getByRole("textbox", { name: "Text" })).toHaveFocus();
    expect(screen.queryByText("Preview")).toBeNull();
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("title", "Save");
    expect(screen.getByRole("dialog").querySelector(".sp-stretch")).toBeNull();
  });

  it("turns selected lines into independent tasks, continues with Enter and saves checked items", async () => {
    const { fetcher } = show();
    click("Work");
    click("Edit");
    const area = screen.getByRole("textbox", { name: "Text" });
    fireEvent.change(area, { target: { value: "Milk\nBread" } });
    area.select();
    click("Checklist");
    const milk = screen.getByRole("switch", { name: "Milk" });
    const bread = screen.getByRole("switch", { name: "Bread" });
    fireEvent.click(milk);
    expect(milk).toHaveAttribute("aria-checked", "true");
    expect(milk.parentElement).toHaveAttribute("data-done", "true");
    expect(bread.parentElement).toHaveAttribute("data-done", "false");
    fireEvent.click(milk);
    expect(milk.parentElement).toHaveAttribute("data-done", "false");
    fireEvent.click(bread);
    const line = screen.getByDisplayValue("Bread");
    line.focus();
    line.setSelectionRange(5, 5);
    fireEvent.keyDown(line, { key: "Enter" });
    expect(screen.getAllByRole("switch")).toHaveLength(3);
    const next = screen.getByRole("textbox", { name: "Checklist 3" });
    expect(next).toHaveFocus();
    fireEvent.change(next, { target: { value: "Apples" } });
    click("Save");
    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
    expect(JSON.parse(fetcher.mock.calls[0][1].body).text).toBe("- [ ] Milk\n- [x] Bread\n- [ ] Apples");
  });

  it("deletes a page in read mode only after confirmation, keeping the notebook", async () => {
    const { fetcher } = show();
    click("Work");
    click("Delete");
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...data, notes: [] }) });
    click("Really delete?");
    await waitFor(() => expect(screen.queryByText(note.text)).toBeNull());
    expect(screen.getByRole("dialog", { name: book.title })).toBeTruthy();
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ action: "delete", id: note.id, revision: 0 });
  });

  it("reorders notebooks and pages by dragging, leaving the same page open", async () => {
    const other = { ...book, id: "222222222222", title: "Personal" };
    const second = { ...note, id: "333333333333", title: "Page two", text: "Other page" };
    const books = [book, other];
    const notes = [note, second];
    const { fetcher, editor } = show("open", false, { books, notes });
    const drag = (from, to, result) => {
      const first = screen.getByRole("button", { name: from });
      const last = screen.getByRole("button", { name: to });
      const dataTransfer = { setData: vi.fn() };
      fetcher.mockResolvedValueOnce({ ok: true, status: 200, json: async () => result });
      fireEvent.dragStart(first, { dataTransfer });
      fireEvent.dragOver(last, { dataTransfer });
      expect(last.dataset.destination).toBe("true");
      fireEvent.drop(last, { dataTransfer });
      fireEvent.dragEnd(first, { dataTransfer });
    };
    drag("Work", "Personal", { books: [other, book], notes });
    await waitFor(() => expect(screen.getAllByRole("button")[0]).toHaveTextContent("Personal"));
    click("Work");
    drag("Page one", "Page two", { books: [other, book], notes: [second, note] });
    await waitFor(() =>
      expect(within(screen.getByRole("navigation")).getAllByRole("button")[1]).toHaveTextContent("Page two"),
    );
    expect(screen.getByText(note.text)).toBeTruthy();
    expect(fetcher.mock.calls.map(([, options]) => JSON.parse(options.body))).toEqual([
      { action: "moveBook", id: book.id, revision: 0, order: [book.id, other.id], targetId: other.id },
      { action: "move", id: note.id, revision: 0, order: [note.id, second.id], targetId: second.id },
    ]);
    expect(editor.start).not.toHaveBeenCalled();
  });

  it("adds a second book from the dashboard and offers a new page there", async () => {
    const { fetcher } = show();
    const next = { id: "ccddaabb1234", title: "New book" };
    fetcher.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...data, books: [book, next] }) });
    click("Add a notebook");
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText("Notebook title"), { target: { value: next.title } });
    fireEvent.click(dialog.getByRole("button", { name: "Add a notebook" }));
    expect(await screen.findByRole("dialog", { name: next.title })).toBeTruthy();
    expect(screen.queryByText(note.text)).toBeNull();
    click("Add a note");
    expect(screen.getByLabelText("Title")).toHaveValue("");
  });

  it("keeps the phone read-only until unlocked without entering dashboard edit mode", () => {
    vi.stubGlobal("innerWidth", 390);
    const { editor, fetcher } = show("locked");
    click("Work");
    expect(screen.getByRole("dialog").querySelector(".sp-stretch")).toBeNull();
    expect(screen.getByText(note.text)).toBeTruthy();
    click("Edit");
    expect(screen.getByRole("button", { name: "Unlock" })).toBeTruthy();
    expect(fetcher).not.toHaveBeenCalled();
    expect(editor.start).not.toHaveBeenCalled();
  });
});
