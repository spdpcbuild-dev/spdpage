// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SettingsContext } from "utils/contexts/settings";
import { ThemeContext } from "utils/contexts/theme";
import { describe, expect, it, vi } from "vitest";

import { defaults } from "../defaults";
import { LanguageContext } from "../text";
import FamilyPage from "./family-page";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "pl" } }) }));
vi.mock("next/head", () => ({ default: () => null }));
vi.mock("utils/hooks/dashboard-language", () => ({ default: () => {} }));
vi.mock("components/services/item", () => ({ default: () => null }));
vi.mock("components/widgets/widget", () => ({ default: () => null }));
vi.mock("components/resolvedicon", () => ({ default: () => null }));
vi.mock("components/errorboundry", () => ({ default: ({ children }) => children }));
vi.mock("./backdrop", () => ({ default: () => null }));
const page = {
  slug: "dom",
  name: "Dom",
  theme: "nebula",
  wallpaper: "none",
  clock: false,
  search: false,
  details: false,
};
const themes = [
  { id: "nebula", name: "Nebula", mode: "dark" },
  { id: "orbit", name: "Orbit", mode: "light" },
];
const settings = { language: "pl", layout: {}, hideErrors: true };
const show = () =>
  render(
    <LanguageContext.Provider value="pl">
      <ThemeContext.Provider value={{ theme: "dark", setTheme: vi.fn() }}>
        <SettingsContext.Provider value={{ settings, setSettings: vi.fn() }}>
          <FamilyPage
            settings={settings}
            weather={[]}
            page={page}
            services={[]}
            bookmarks={[]}
            spdpage={{ appearance: { ...defaults, theme: "nebula", wallpaper: "none" }, themes }}
          />
        </SettingsContext.Provider>
      </ThemeContext.Provider>
    </LanguageContext.Provider>,
  );
describe("household theme control", () => {
  it("places the only editable control at the bottom, not in the header", async () => {
    const fetcher = vi.fn(async (_resource, options) => ({
      ok: true,
      json: async () => (options?.method === "POST" ? { theme: "orbit" } : { page, services: [], bookmarks: [] }),
    }));
    vi.stubGlobal("fetch", fetcher);
    const { container } = show();
    const select = screen.getByRole("combobox", { name: "Motyw" });
    expect(select.closest("footer.sp-family-footer")).toBeTruthy();
    expect(container.querySelector("header select")).toBeNull();
    expect(container.querySelector(".sp-footer-button")).toBeNull();
    expect(container.querySelector("main").lastElementChild.tagName).toBe("FOOTER");
    fireEvent.change(select, { target: { value: "orbit" } });
    await waitFor(() => expect(select.value).toBe("orbit"));
    const writes = fetcher.mock.calls.filter(([, options]) => options?.method === "POST");
    expect(writes).toHaveLength(1);
    expect(JSON.parse(writes[0][1].body)).toEqual({ action: "theme", slug: "dom", theme: "orbit" });
    vi.unstubAllGlobals();
  });
});
