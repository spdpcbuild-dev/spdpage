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
function show(access = "open", settings = false) {
  const editor = {
    start: vi.fn(),
    go: vi.fn(),
    send: vi.fn().mockResolvedValue({ books: [book], notes: [] }),
    data: { services: [], bookmarks: [], order: [] },
  };
  const fetcher = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => data });
  vi.stubGlobal("fetch", fetcher);
  render(
    <AppearanceContext.Provider value={{ access, loadAccess: vi.fn() }}>
      <EditorContext.Provider value={editor}>
        <SWRConfig
          value={{ provider: () => new Map(), fallback: { [url]: settings ? { notes: [], books: [] } : data } }}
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
    click("Edit");
    click("Blue");
    const area = screen.getByLabelText("Text", { selector: "textarea" });
    fireEvent.change(area, { target: { value: "Updated" } });
    const image = "data:image/jpeg;base64,example";
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width: 200, height: 100, close: vi.fn() }));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ fillRect: vi.fn(), drawImage: vi.fn() });
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(image);
    fireEvent.paste(area, { clipboardData: { files: [new File(["pixels"], "shot.png", { type: "image/png" })] } });
    expect(await screen.findByAltText("Screenshot 1")).toHaveAttribute("src", image);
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
