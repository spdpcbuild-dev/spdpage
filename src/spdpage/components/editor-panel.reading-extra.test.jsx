// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import { LanguageContext } from "../text";

import EditorPanel from "./editor-panel";

vi.mock("utils/proxy/use-widget-api", () => ({ default: () => ({ data: undefined }) }));
vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ i18n: { language: "pl" }, t: (key) => key }),
}));

it.each([
  ["audiobookshelf", "Pokaż nazwy bibliotek"],
  ["navidrome", "Pokaż najnowsze albumy"],
  ["jellystat", null],
  ["komga", "Pokaż ostatnio dodane książki"],
  ["romm", "Pokaż nazwy platform"],
])("shows the common editor layout and privacy defaults for %s", (type, privateLabel) => {
  render(
    <LanguageContext.Provider value="pl">
      <AppearanceContext.Provider value={{ appearance: defaults }}>
        <EditorContext.Provider
          value={{
            view: {
              page: "service",
              entry: {
                name: type,
                path: [0, 0],
                main: { href: "https://service.test/" },
                widget: { type, values: { url: "https://service.test/", extended: "false" }, fields: null, extra: "" },
              },
            },
            open: true,
            access: "open",
            data: { services: [{ name: "Main", group: true, path: [0], items: [] }] },
          }}
        >
          <EditorPanel />
        </EditorContext.Provider>
      </AppearanceContext.Provider>
    </LanguageContext.Provider>,
  );
  const mode = screen.getByRole("combobox", { name: "Widok widgetu" });
  const extra = screen.getByRole("region", { name: "Ustawienia dodatkowe" });
  expect(mode).toHaveValue("standard");
  expect(within(extra).getAllByRole("switch").length).toBeGreaterThan(0);
  expect(mode.compareDocumentPosition(extra) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const limit = within(extra).getByLabelText("Liczba wierszy (1–10)");
  expect([...limit.options].map((option) => option.value)).toEqual(Array.from({ length: 10 }, (_, i) => String(i + 1)));
  if (privateLabel) {
    const privacy = within(extra).getByRole("switch", { name: privateLabel });
    expect(privacy).toHaveAttribute("aria-checked", "false");
    fireEvent.click(privacy);
    expect(privacy).toHaveAttribute("aria-checked", "true");
  }
  fireEvent.change(mode, { target: { value: "extended" } });
  expect(mode).toHaveValue("extended");
  expect(within(extra).getAllByRole("switch").length).toBeGreaterThan(0);
});
