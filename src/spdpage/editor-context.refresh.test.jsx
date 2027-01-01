// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { expect, it, vi } from "vitest";

import { AppearanceContext, request } from "./context";
import { EditorProvider, useEditor } from "./editor-context";

const { router, mutate } = vi.hoisted(() => ({
  router: { asPath: "/", replace: vi.fn(async () => true) },
  mutate: vi.fn(async () => {}),
}));
vi.mock("next/router", () => ({ useRouter: () => router }));
vi.mock("swr", () => ({ useSWRConfig: () => ({ mutate }) }));
vi.mock("./context", async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, request: vi.fn() };
});

let editor;
function Probe() {
  const current = useEditor();
  useEffect(() => {
    editor = current;
  }, [current]);
  return (
    <output>
      {String(current.editing)}:{String(current.open)}
    </output>
  );
}

it("acknowledges local configuration changes without closing the editor or reloading the document", async () => {
  request.mockImplementation(async (url) => ({ ok: true, data: url === "/api/hash" ? { hash: "saved" } : {} }));
  const loadAccess = vi.fn();
  render(
    <AppearanceContext.Provider value={{ available: true, access: "open", loadAccess }}>
      <EditorProvider>
        <Probe />
      </EditorProvider>
    </AppearanceContext.Provider>,
  );
  await act(() => editor.start());
  expect(screen.getByText("true:true")).toBeTruthy();
  await act(() => editor.refreshPage());
  expect(router.replace).toHaveBeenCalledWith("/", undefined, { scroll: false });
  expect(mutate).toHaveBeenCalledWith("/api/services");
  expect(editor.getLocalConfigHash()).toBe("saved");
  expect(localStorage.getItem("hash")).toBe("saved");
  expect(screen.getByText("true:true")).toBeTruthy();
});
