// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import { metricOptions } from "../extended/metric-history";
import { LanguageContext } from "../text";

import EditorPanel from "./editor-panel";

vi.mock("utils/proxy/use-widget-api", () => ({ default: () => ({ data: undefined }) }));
vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ i18n: { language: "pl" }, t: (key) => key }),
}));

it.each(["gamedig", "minecraft", "mastodon", "azuredevops", "gitlab"])(
  "uses shared additional metric switches and view dropdown for %s",
  (type) => {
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
                  widget: {
                    type,
                    values: { url: "https://service.test/", extended: "false" },
                    fields: null,
                    extra: "",
                  },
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
    const group = within(extra).getByRole("group", { name: "Historia obserwowanych parametrów" });
    expect(mode).toHaveValue("standard");
    expect(within(group).getAllByRole("switch")).toHaveLength(metricOptions(type).length);
    fireEvent.click(within(group).getAllByRole("switch").at(-1));
    fireEvent.change(mode, { target: { value: "extended" } });
    expect(mode).toHaveValue("extended");
    expect(within(group).getAllByRole("switch")).toHaveLength(metricOptions(type).length);
  },
);
