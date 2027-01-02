// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import { translations } from "../languages";
import { en, LanguageContext, pl } from "../text";
import { widgetCategory, widgetChoices } from "../widget-categories";
import groups from "../widget-categories.json";
import widgetOptions from "../widget-options.json";

import EditorPanel from "./editor-panel";
import WidgetPicker from "./widget-picker";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "pl" } }) }));

afterEach(cleanup);

function show(initial = "", changed = vi.fn(), language = "pl") {
  function Example() {
    const [value, setValue] = useState(initial);
    return (
      <LanguageContext.Provider value={language}>
        <WidgetPicker
          value={value}
          onChange={(next) => {
            changed(next);
            setValue(next);
          }}
        />
      </LanguageContext.Provider>
    );
  }
  render(<Example />);
  return changed;
}

describe("widget catalogue", () => {
  it("classifies each available widget exactly once", () => {
    const ids = Object.values(groups).flat();
    expect(ids).toHaveLength(177);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual(Object.keys(widgetOptions).sort());
    expect(widgetCategory("overseerr")).toBe("media");
  });
  it("filters and searches globally by name or type, ignoring punctuation and case", () => {
    expect(widgetChoices({ category: "monitoring" }).map(([id]) => id)).toContain("netdata");
    expect(widgetChoices({ category: "monitoring" }).map(([id]) => id)).not.toContain("plex");
    expect(widgetChoices({ category: "gaming", search: "netDATA" })).toEqual([["netdata", "Netdata"]]);
    expect(widgetChoices({ search: "Pi-hole" }).map(([id]) => id)).toEqual(["pihole"]);
  });
  it("selects filtered widgets only when explicitly selected", () => {
    const changed = show();
    const category = screen.getByLabelText("Kategoria Widgetu");
    const search = screen.getByLabelText("Wyszukaj widget");
    const widget = screen.getByLabelText("Widget");
    expect(widget.options.length).toBe(178);
    fireEvent.change(category, { target: { value: "monitoring" } });
    expect(widget.options.length).toBe(groups.monitoring.length + 1);
    expect(changed).not.toHaveBeenCalled();
    fireEvent.change(search, { target: { value: "Plex" } });
    expect(category.value).toBe("");
    expect([...widget.options].map((x) => x.value)).toContain("plex");
    fireEvent.change(widget, { target: { value: "plex" } });
    expect(changed).toHaveBeenCalledWith("plex");
    fireEvent.change(search, { target: { value: "not-a-widget-at-all" } });
    expect(screen.getByText("Brak pasujących widgetów")).toBeTruthy();
    expect(widget.value).toBe("plex");
    expect(changed).toHaveBeenCalledTimes(1);
    fireEvent.change(category, { target: { value: "backup" } });
    expect(search.value).toBe("");
    expect(widget.value).toBe("plex");
    expect([...widget.options].map((x) => x.value)).toContain("scrutiny");
  });

  it("keeps all category and search labels translated in the six GUI languages", () => {
    const keys = [
      "widgetCategory",
      "widgetAllCategories",
      "widgetSearch",
      "widgetSearchHint",
      "widgetCurrent",
      "widgetMatches",
      "widgetNoMatches",
      ...Object.keys(groups).map((id) => `widgetCategory_${id}`),
    ];
    for (const table of [en, pl, ...Object.values(translations).map((entry) => entry.text)]) {
      for (const key of keys) expect(table[key]).toBeTruthy();
    }
  });
  it("documents each actual category and count in both languages", () => {
    for (const suffix of ["", ".pl"]) {
      const doc = readFileSync(`docs/widget-catalogue${suffix}.md`, "utf8");
      for (const [category, ids] of Object.entries(groups)) {
        const section = doc.split(`<!--category-id:${category}-->`)[1].split("\n## ")[0];
        const rows = [...section.matchAll(/<!--widget-id:([^>]+)-->/g)].map((match) => match[1]);
        expect(rows.sort()).toEqual([...ids].sort());
        for (const type of ids) {
          expect(section).toContain(`| ${widgetOptions[type].title} <!--widget-id:${type}-->`);
        }
      }
      const recommendations = readFileSync(`docs/recommended-stack${suffix}.md`, "utf8");
      expect(recommendations).not.toContain("<!--category-id:");
    }
  });
  it("does not reset widget options while browsing the actual shortcut editor", () => {
    const view = {
      page: "service",
      entry: {
        name: "Uptime Kuma",
        path: [0, 0],
        main: { href: "https://service.test/" },
        widget: {
          type: "uptimekuma",
          values: { url: "https://service.test/", slug: "public", extended: "false", kumaHistoryCount: "55" },
          fields: undefined,
          extra: "",
        },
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
    expect(screen.getByLabelText("Widget").value).toBe("uptimekuma");
    fireEvent.change(screen.getByLabelText("Kategoria Widgetu"), { target: { value: "finance" } });
    fireEvent.change(screen.getByLabelText("Wyszukaj widget"), { target: { value: "Netdata" } });
    expect(screen.getByLabelText("Widget").value).toBe("uptimekuma");
    expect(screen.getByLabelText("Liczba pomiarów (1–100)").value).toBe("55");
  });
  it("preserves imported legacy and custom types", () => {
    const changed = show("my-private-widget");
    expect(screen.getByLabelText("Kategoria Widgetu").value).toBe("other");
    expect(screen.getByLabelText("Widget").value).toBe("my-private-widget");
    fireEvent.change(screen.getByLabelText("Kategoria Widgetu"), { target: { value: "gaming" } });
    expect(screen.getByLabelText("Widget").value).toBe("my-private-widget");
    expect(changed).not.toHaveBeenCalled();
  });
});
