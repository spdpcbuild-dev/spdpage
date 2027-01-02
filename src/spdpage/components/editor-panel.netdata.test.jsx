// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import { LanguageContext } from "../text";

import EditorPanel from "./editor-panel";

const { useNetdata } = vi.hoisted(() => ({ useNetdata: vi.fn() }));
vi.mock("../extended/netdata-client", () => ({ useNetdata }));
vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ i18n: { language: "pl" }, t: (key) => key }),
}));
const nodes = [
  { id: "@local", name: "Parent", state: "online" },
  { id: "child", name: "Child", state: "online" },
];
const metrics = [{ id: "system.cpu", title: "CPU usage", units: "%", dimensions: ["user"] }];

it("shows local chart options in standard mode and retains them when changing view", () => {
  useNetdata.mockImplementation((_identity, mode) => ({ data: mode === "hosts" ? nodes : metrics }));
  const view = {
    page: "service",
    entry: {
      name: "Netdata",
      path: [0, 0],
      main: { href: "https://service.test/" },
      widget: {
        type: "netdata",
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
  const mode = screen.getByRole("combobox", { name: "Widok widgetu" });
  expect(mode.value).toBe("standard");
  const unit = screen.getByRole("combobox", { name: "Jednostka prędkości RX/TX" });
  fireEvent.change(unit, { target: { value: "MB/s" } });
  expect(unit.value).toBe("MB/s");
  expect(screen.getByRole("switch", { name: "netdata.rx" })).toBeChecked();
  expect(screen.getByRole("switch", { name: "netdata.tx" })).toBeChecked();
  expect(screen.queryByRole("switch", { name: "Child · Online" })).not.toBeInTheDocument();
  expect(screen.queryByRole("combobox", { name: "Przeglądaj katalog hosta" })).not.toBeInTheDocument();
  const cpu = () => within(screen.getByText("Wykorzystanie procesora").closest(".sp-netdata-metric-option"));
  const chart = cpu().getByRole("switch", { name: "Wykres historyczny" });
  fireEvent.click(chart);
  expect(chart).toBeChecked();
  fireEvent.change(mode, { target: { value: "extended" } });
  expect(mode.value).toBe("extended");
  expect(screen.queryByRole("switch", { name: "Child · Online" })).not.toBeInTheDocument();
  expect(cpu().getByRole("switch", { name: "Wykres historyczny" })).toBeChecked();
  fireEvent.change(mode, { target: { value: "standard" } });
  expect(mode.value).toBe("standard");
  expect(cpu().getByRole("switch", { name: "Wykres historyczny" })).toBeChecked();
});
