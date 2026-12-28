// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import { LanguageContext } from "../text";
import EditorPanel from "./editor-panel";

vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ i18n: { language: "pl" }, t: (key) => key }),
}));
const main = { href: "https://service.example.test/" };
const values = { url: "https://api.example.test/" };
function show(type, language = "pl") {
  const view = {
    page: "service",
    entry: { name: "Service", path: [0, 0], main, widget: { type, values, fields: undefined, extra: "" } },
  };
  const data = { services: [{ name: "Main", group: true, path: [0], items: [] }] };
  return render(
    <LanguageContext.Provider value={language}>
      <AppearanceContext.Provider value={{ appearance: defaults }}>
        <EditorContext.Provider value={{ view, open: true, access: "open", data }}>
          <EditorPanel />
        </EditorContext.Provider>
      </AppearanceContext.Provider>
    </LanguageContext.Provider>,
  );
}
const hint = "Jeśli wklejasz adres z przeglądarki, usuń końcowy ukośnik (/).";
describe("widget URL hint", () => {
  it.each(["speedtest", "hbm", "adguard"])("shows it only under the base URL for %s", (type) => {
    show(type);
    const input = screen.getByDisplayValue(values.url);
    const link = screen.getByDisplayValue(main.href);
    const hintNode = screen.getByText(hint);
    expect(input.getAttribute("aria-describedby")).toBe(hintNode.id);
    expect(link.getAttribute("aria-describedby")).toBeNull();
    expect(input.value).toBe(values.url);
    fireEvent.change(input, { target: { value: "https://api.example.test/new/" } });
    expect(input.value).toBe("https://api.example.test/new/");
  });
  it.each(["customapi", "feed", "nintendo"])("omits it for full endpoint widget %s", (type) => {
    show(type);
    expect(screen.queryByText(hint)).toBeNull();
  });
});
