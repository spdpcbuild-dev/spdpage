// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import { LanguageContext } from "../text";
import EditorPanel from "./editor-panel";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "pl" }, t: (key) => key }) }));

it("provides separate switches for telemetry and each live chart in the extended editor", () => {
  const view = {
    page: "service",
    entry: {
      name: "PeaNUT",
      path: [0, 0],
      main: { href: "https://service.test/" },
      widget: {
        type: "peanut",
        values: { url: "https://service.test/", extended: "false" },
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
  expect(screen.getByRole("combobox", { name: "Widok widgetu" }).value).toBe("standard");
  const details = screen.getByRole("group", { name: "Dodatkowe dane UPS" });
  const charts = screen.getByRole("group", { name: "Wykresy na żywo" });
  expect(within(details).getAllByRole("switch").length).toBeGreaterThan(48);
  expect(screen.queryByText("Otoczenie")).toBeNull();
  expect(screen.queryByRole("switch", { name: "Temperatura otoczenia" })).toBeNull();
  expect(screen.queryByRole("switch", { name: "Wilgotność otoczenia" })).toBeNull();
  expect(within(charts).getAllByRole("switch")).toHaveLength(4);
  const runtime = within(details).getByRole("switch", { name: "Szacowany czas pracy" });
  expect(runtime).toHaveAttribute("aria-checked", "true");
  fireEvent.click(runtime);
  expect(runtime).toHaveAttribute("aria-checked", "false");
  const chart = within(charts).getByRole("switch", { name: "Obciążenie UPS" });
  expect(chart).toHaveAttribute("aria-checked", "false");
  fireEvent.click(chart);
  expect(chart).toHaveAttribute("aria-checked", "true");
});
