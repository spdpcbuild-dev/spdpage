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
it("shows the group and monitor filters and individually configurable history controls", () => {
  const view = {
    page: "service",
    entry: {
      name: "Uptime Kuma",
      path: [0, 0],
      main: { href: "https://service.test/" },
      widget: {
        type: "uptimekuma",
        values: {
          url: "https://service.test/",
          slug: "public",
          extended: "false",
          kumaHistoryCount: "55",
          kumaGroups: "LAN, WAN",
          kumaHistory: "false",
          kumaChart: "true",
        },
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
  expect(screen.getByRole("switch", { name: "Widok rozszerzony" })).toHaveAttribute("aria-checked", "false");
  expect(screen.getByLabelText("Grupy do pokazania").value).toBe("LAN, WAN");
  expect(screen.getByLabelText("Monitory do pokazania").value).toBe("");
  const count = screen.getByLabelText("Liczba pomiarów (1–100)");
  expect(count.options.length).toBe(100);
  expect(count.value).toBe("55");
  fireEvent.change(count, { target: { value: "100" } });
  expect(count.value).toBe("100");
  const history = screen.getByRole("switch", { name: "Historia pomiarów" });
  const chart = screen.getByRole("switch", { name: "Wykres opóźnień" });
  expect(history.getAttribute("aria-checked")).toBe("false");
  expect(chart.getAttribute("aria-checked")).toBe("true");
  fireEvent.click(history);
  expect(history.getAttribute("aria-checked")).toBe("true");
  expect(chart.getAttribute("aria-checked")).toBe("true");
});
