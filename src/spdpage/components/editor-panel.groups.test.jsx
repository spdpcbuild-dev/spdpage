// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import { translations } from "../languages";
import { en, LanguageContext, pl } from "../text";
import EditorPanel from "./editor-panel";

vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ i18n: { language: "pl" }, t: (key) => key }),
}));

it("keeps section name, edit, order and expansion controls together above the list", () => {
  const go = vi.fn();
  const run = vi.fn();
  const first = { name: "Services", group: true, path: [0], items: [{ name: "AdGuard Home", path: [0, 0] }] };
  const second = { name: "Tools", group: true, path: [1], items: [] };
  const data = { services: [first, second], bookmarks: [], layout: {}, order: [], broken: {} };
  const show = (group) => (
    <LanguageContext.Provider value="pl">
      <AppearanceContext.Provider value={{ appearance: defaults }}>
        <EditorContext.Provider value={{ view: { page: "home", group }, open: true, access: "open", data, go, run }}>
          <EditorPanel />
        </EditorContext.Provider>
      </AppearanceContext.Provider>
    </LanguageContext.Provider>
  );
  const { rerender } = render(show("Services"));
  const bookmarks = screen.getByRole("button", { name: "Ustawienia Zakładek" });
  expect(bookmarks.querySelector(".sp-bookmark-settings-label svg")).toBeTruthy();
  const header = screen.getByRole("button", { name: "Services" }).closest(".sp-group-head");
  expect(header).toBeTruthy();
  expect(within(header).getByRole("button", { name: "Services" })).toHaveAttribute("aria-expanded", "true");
  expect(within(header).getByRole("button", { name: "Services (1)" })).toHaveAttribute("aria-expanded", "true");
  expect(within(header).getByRole("button", { name: "Przesuń wyżej: Services" })).toBeDisabled();
  const move = within(header).getByRole("button", { name: "Przesuń niżej: Services" });
  const controls = move.closest(".sp-group-order");
  expect(controls).toBeTruthy();
  expect([...controls.children].map((button) => button.getAttribute("aria-label"))).toEqual([
    "Nazwa i ikona: Services",
    "Przesuń wyżej: Services",
    "Przesuń niżej: Services",
  ]);
  expect(controls.previousElementSibling).toBe(within(header).getByRole("button", { name: "Services" }));
  expect(controls.nextElementSibling).toBe(within(header).getByRole("button", { name: "Services (1)" }));
  fireEvent.click(move);
  expect(run).toHaveBeenCalledWith({ action: "order", names: ["Tools", "Services"] });
  expect(go).not.toHaveBeenCalled();
  fireEvent.click(within(header).getByRole("button", { name: "Nazwa i ikona: Services" }));
  expect(go).toHaveBeenCalledWith({ page: "group", kind: "services", entry: first });
  const list = screen.getByRole("button", { name: "AdGuard Home" });
  expect(list.closest(".sp-group-content")).toBe(header.nextElementSibling);
  fireEvent.click(within(header).getByRole("button", { name: "Services (1)" }));
  expect(go).toHaveBeenLastCalledWith({ page: "home", group: undefined });
  rerender(show(undefined));
  expect(screen.queryByRole("button", { name: "AdGuard Home" })).toBeNull();
  expect(screen.getByRole("button", { name: "Services" })).toHaveAttribute("aria-expanded", "false");
});

describe("settings of a single bookmarks menu", () => {
  const data = {
    services: [],
    bookmarks: [
      { name: "Media", group: true, path: [0], items: [] },
      { name: "Tools", group: true, path: [1], items: [] },
    ],
    layout: {},
    order: [],
    broken: {},
    general: { bookmarksStyle: "" },
  };
  const show = (language, linksView, page, change = vi.fn(), save = vi.fn()) => (
    <LanguageContext.Provider value={language}>
      <AppearanceContext.Provider
        value={{ appearance: { ...defaults, bookmarks: "above", linksView }, active: true, change, save }}
      >
        <EditorContext.Provider
          value={{ view: { page, kind: "bookmarks" }, open: true, access: "open", data, go: vi.fn(), run: vi.fn() }}
        >
          <EditorPanel />
        </EditorContext.Provider>
      </AppearanceContext.Provider>
    </LanguageContext.Provider>
  );

  it.each(
    Object.entries({
      en,
      pl,
      ...Object.fromEntries(Object.entries(translations).map(([id, value]) => [id, value.text])),
    }),
  )("uses singular placement labels only for the menu in %s", (language, labels) => {
    const { rerender } = render(show(language, "single", "bookmarks"));
    expect(screen.getByRole("button", { name: labels.links_single_above })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: labels.links_single_below })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: labels.links_above })).not.toBeInTheDocument();
    for (const style of ["small", "large"]) {
      rerender(show(language, style, "bookmarks"));
      expect(screen.getByRole("button", { name: labels.links_above })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: labels.links_below })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: labels.links_single_above })).not.toBeInTheDocument();
    }
  });

  it("groups both arrows together without modifying the dashboard order", () => {
    const change = vi.fn();
    const save = vi.fn();
    const { container } = render(show("pl", "single", "menu", change, save));
    expect(container.querySelector(".sp-menu-group")).toBeNull(); // the editor is portaled
    const down = screen.getByRole("button", { name: "Przesuń niżej: Media" });
    const row = down.closest("summary");
    expect(row.querySelector(".sp-menu-group-label")).toHaveTextContent("Media");
    const controls = row.querySelector(".sp-menu-group-order");
    expect(controls).toContainElement(down);
    expect(controls.previousElementSibling).toBe(row.querySelector(".sp-menu-group-label"));
    expect(controls.nextElementSibling).toBe(row.querySelector(".sp-menu-group-count"));
    expect(controls.nextElementSibling).toHaveTextContent("0");
    expect(within(row).getByRole("button", { name: "Przesuń wyżej: Media" })).toBeDisabled();
    fireEvent.click(down);
    expect(change).toHaveBeenCalledWith({ menuOrder: { groups: ["Tools", "Media"], links: {} } });
    expect(save).toHaveBeenCalledTimes(1);
  });
});
