// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";

import { AppearanceContext, request } from "./context";
import { EditorProvider, useEditor } from "./editor-context";

vi.mock("next/router", () => ({ useRouter: () => ({}) }));
vi.mock("swr", () => ({ useSWRConfig: () => ({ mutate: vi.fn() }) }));
vi.mock("./context", async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, request: vi.fn() };
});
const href = "https://test.example.test";
const entry = { name: "Photos", path: [0, 0], main: { href } };
const data = { bookmarks: [{ group: true, name: "Media", items: [entry] }] };
const loadAccess = vi.fn();
let editor;
function Probe() {
  const current = useEditor();
  useEffect(() => {
    editor = current;
  }, [current]);
  return (
    <output>
      {String(current.editing)}:{String(current.open)}:{current.view.page}:{String(current.view.bookmarkOnly)}
    </output>
  );
}
const show = () => {
  request.mockResolvedValue({ ok: true, data });
  return render(
    <AppearanceContext.Provider value={{ available: true, access: "open", loadAccess }}>
      <EditorProvider>
        <Probe />
      </EditorProvider>
    </AppearanceContext.Provider>,
  );
};
describe("independent bookmark editor", () => {
  it("opens a bookmark and returns through its list without enabling page editing", async () => {
    show();
    await act(() => editor.openBookmark("Media", "Photos", href));
    expect(screen.getByText("false:true:bookmark:true")).toBeTruthy();
    act(() => editor.go({ page: "bookmarks" }));
    expect(screen.getByText("false:true:bookmarks:true")).toBeTruthy();
    act(() => editor.close());
    expect(screen.getByText("false:false:bookmarks:true")).toBeTruthy();
  });
  it("preserves intentionally enabled page editing", async () => {
    show();
    await act(() => editor.start());
    await act(() => editor.openBookmark("Media", "Photos", href));
    expect(screen.getByText("true:true:bookmark:false")).toBeTruthy();
    act(() => editor.close());
    expect(screen.getByText("true:false:bookmark:false")).toBeTruthy();
  });
});
