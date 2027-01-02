// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import { LanguageContext } from "../text";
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
  expect(move.closest(".sp-group-order")).toBeTruthy();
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
