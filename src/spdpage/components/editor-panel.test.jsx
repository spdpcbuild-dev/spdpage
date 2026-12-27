// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import EditorPanel from "./editor-panel";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "pl" } }) }));

afterEach(() => {
  cleanup();
  localStorage.removeItem("spdpage-editor-side-window");
});

function show(name) {
  localStorage.setItem(
    "spdpage-editor-side-window",
    JSON.stringify({ floating: true, left: 40, top: 40, width: 400, height: 350 }),
  );
  const view = { page: "header", entry: { name, main: {}, path: [0] } };
  render(
    <AppearanceContext.Provider value={{ appearance: defaults }}>
      <EditorContext.Provider value={{ view, open: true, access: "open", data: {} }}>
        <EditorPanel />
      </EditorContext.Provider>
    </AppearanceContext.Provider>,
  );
}

it("keeps the floating editor header outside the scroll area and shows one resource guide", () => {
  show("resources");
  const panel = screen.getByRole("dialog");
  expect(panel.dataset.side).toBe("none");
  expect(panel.querySelector(".sp-grip").parentElement).toBe(panel);
  expect(panel.querySelector(".sp-panel-scroll form")).toBeTruthy();
  expect(screen.getByRole("link").href).toBe("https://gethomepage.dev/widgets/info/resources/");
  expect(screen.getByText(/Beszela lub Glances/)).toBeTruthy();
});

it("falls back to one general guide for a widget without a dedicated page", () => {
  show("custom");
  expect(screen.getByRole("link").href).toBe("https://gethomepage.dev/widgets/");
});

it("distinguishes inherited, enabled and disabled widget values without checkboxes", () => {
  show("resources");
  const cpu = screen.getByRole("switch", { name: "Procesor" });
  const reset = screen.getByRole("button", { name: "Domyślnie: Procesor" });
  expect(reset.disabled).toBe(true);
  fireEvent.click(cpu);
  expect(cpu.getAttribute("aria-checked")).toBe("true");
  fireEvent.click(cpu);
  expect(cpu.getAttribute("aria-checked")).toBe("false");
  expect(reset.disabled).toBe(false);
  fireEvent.click(reset);
  expect(reset.disabled).toBe(true);
});
