// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AppearanceContext } from "../context";
import { EditorContext } from "../editor-context";
import { familyKey, normalizePage } from "../family";
import { FamilyForm } from "./family-form";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "pl" } }) }));
afterEach(cleanup);
it("saves local ordering and labels without sending a dashboard edit", async () => {
  const entry = normalizePage({ slug: "home", name: "Home" });
  const data = {
    services: [
      {
        name: "Media",
        group: true,
        items: ["A", "B"].map((name, index) => ({ name, path: [0, index], main: { showOn: "home" } })),
      },
    ],
    bookmarks: [],
    revision: 1,
  };
  const editor = { run: vi.fn(), send: vi.fn().mockResolvedValue({ pages: [entry] }), data };
  const saved = vi.fn();
  render(
    <AppearanceContext.Provider value={{ themes: [{ id: "nebula", name: "Nebula" }] }}>
      <EditorContext.Provider value={editor}>
        <FamilyForm entry={entry} onFamily={saved} />
      </EditorContext.Provider>
    </AppearanceContext.Provider>,
  );
  fireEvent.click(screen.getByText("Kolejność i wygląd kafli"));
  fireEvent.click(screen.getByRole("button", { name: "Przesuń wyżej: B" }));
  fireEvent.click(screen.getByRole("button", { name: "Edytuj: B" }));
  fireEvent.change(screen.getByPlaceholderText("B"), { target: { value: "Radio" } });
  fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));
  await waitFor(() => expect(saved).toHaveBeenCalled());
  const { page } = JSON.parse(editor.send.mock.calls[0][1].body);
  expect(page.order).toEqual(["B", "A"].map((name) => familyKey("services", "Media", name)));
  expect(page.tiles[page.order[0]].label).toBe("Radio");
  expect(editor.run).not.toHaveBeenCalled();
});
