// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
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

it.each(["gitea", "backrest", "bazarr", "arcane", "netmap"])(
  "keeps %s additional settings visible and separate while standard view is selected",
  (type) => {
    const view = {
      page: "service",
      entry: {
        name: type,
        path: [0, 0],
        main: { href: "https://service.test/" },
        widget: { type, values: { url: "https://service.test/", extended: "false" }, fields: null, extra: "" },
      },
    };
    render(
      <LanguageContext.Provider value="pl">
        <AppearanceContext.Provider value={{ appearance: defaults }}>
          <EditorContext.Provider
            value={{
              view,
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
    const details = screen.getByRole("region", { name: "Ustawienia dodatkowe" });
    expect(mode).toHaveValue("standard");
    expect(details).not.toContainElement(mode);
    expect(within(details).getAllByRole("switch").length).toBeGreaterThan(0);
    expect(mode.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
);
