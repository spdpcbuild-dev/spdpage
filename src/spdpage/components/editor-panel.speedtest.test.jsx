// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import { LanguageContext } from "../text";
import EditorPanel from "./editor-panel";

vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ i18n: { language: "pl" }, t: (key) => key }),
}));

it("offers every whole number 1–10 for the extended Speedtest Tracker", () => {
  const view = {
    page: "service",
    entry: {
      name: "Speedtest",
      path: [0, 0],
      main: { href: "https://service.test/" },
      widget: {
        type: "speedtest",
        values: { url: "https://service.test/", version: "2", extended: "false", showCount: "3" },
        fields: null,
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
  const field = screen.getByLabelText("Liczba ostatnich pomiarów");
  expect([...field.options].map((option) => option.value)).toEqual(Array.from({ length: 10 }, (_, i) => String(i + 1)));
  expect(field.value).toBe("3");
  const extra = screen.getByRole("region", { name: "Ustawienia dodatkowe" });
  const standard = screen.getByRole("group", { name: "Pokazywane dane" });
  expect(extra).toContainElement(field);
  expect(standard).not.toContainElement(field);
  expect(standard.compareDocumentPosition(extra) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.change(field, { target: { value: "9" } });
  expect(field.value).toBe("9");
  const mode = screen.getByRole("switch", { name: "Widok rozszerzony" });
  expect(screen.getByText("Widok standardowy")).toBeInTheDocument();
  expect(mode.compareDocumentPosition(standard) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(mode).toHaveAttribute("aria-checked", "false");
  fireEvent.click(mode);
  expect(mode).toHaveAttribute("aria-checked", "true");
  expect(screen.getByLabelText("Liczba ostatnich pomiarów").value).toBe("9");
  fireEvent.click(mode);
  expect(mode).toHaveAttribute("aria-checked", "false");
  expect(screen.getByLabelText("Liczba ostatnich pomiarów").value).toBe("9");
});
