// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import AppearancePanel from "./appearance-panel";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "en" } }) }));
vi.mock("./alerts-view", () => ({ default: () => <div>Alert preferences</div> }));

const button = (name) => screen.getByRole("button", { name });

function show(wide = true, access = "open", pending = 0) {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue({
        ok: true,
        json: async () => ({
          pending: Array.from({ length: pending }, (_, id) => ({ id, dns: `service-${id}.local` })),
          notices: [],
          settings: { widgetGroup: "Lab" },
        }),
      }),
  );
  vi.stubGlobal("matchMedia", () => ({ matches: wide, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const appearance = {
    appearance: defaults,
    saved: defaults,
    themes: [],
    uploads: [],
    loadAccess: vi.fn(),
    discard: vi.fn(),
    access,
  };
  const editor = { go: vi.fn(), load: vi.fn(), data: { services: [], bookmarks: [], revision: 1 } };
  render(
    <AppearanceContext.Provider value={appearance}>
      <EditorContext.Provider value={editor}>
        <SWRConfig value={{ provider: () => new Map(), fallback: { "/api/spdpage/pages?edit=1": { pages: [] } } }}>
          <AppearancePanel first={wide ? "families" : null} onClose={vi.fn()} />
        </SWRConfig>
      </EditorContext.Provider>
    </AppearanceContext.Provider>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.removeItem("spdpage-settings-side");
  localStorage.removeItem("spdpage-editor-side");
  localStorage.removeItem("spdpage-settings-side-window");
  localStorage.removeItem("spdpage-editor-side-window");
  localStorage.removeItem("spdpage-proposals-window");
});

describe("Settings panel", () => {
  it("keeps the family form and notifications inside settings", () => {
    show();
    fireEvent.click(button("Add a page"));
    expect(screen.getByRole("heading", { name: "Add a page" })).toBeTruthy();
    fireEvent.click(button("Back"));
    expect(button("Add a page")).toBeTruthy();
    fireEvent.click(button("Notifications"));
    expect(screen.getByText("Alert preferences")).toBeTruthy();
  });

  it("keeps both pages behind edit access", () => {
    show(true, "locked");
    expect(screen.queryByText("Add a page")).toBeNull();
    fireEvent.click(button("Notifications"));
    expect(screen.queryByText("Alert preferences")).toBeNull();
  });

  it("shows a pending application count only with edit access", async () => {
    show(true, "open", 3);
    const indicator = await screen.findByRole("button", { name: "Bookmark and widget proposals: 3" });
    expect(indicator.querySelector(".sp-discovery-count").textContent).toBe("3");
    cleanup();
    show(true, "locked", 3);
    await waitFor(() => expect(button("Automation")).toBeTruthy());
    expect(screen.queryByText("3")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("opens a separate proposal window and remembers its own width after resizing", async () => {
    vi.stubGlobal("PointerEvent", MouseEvent);
    vi.stubGlobal("innerWidth", 1200);
    vi.stubGlobal("innerHeight", 850);
    show(true, "open", 1);
    const parent = screen.getByRole("dialog", { name: "Settings" });
    fireEvent.click(await screen.findByRole("button", { name: "Bookmark and widget proposals: 1" }));
    const child = screen.getByRole("dialog", { name: "Bookmark and widget proposals" });
    expect(parent.dataset.side).toBe("right");
    expect(child.dataset.side).toBe("none");
    expect(child.querySelectorAll(".sp-stretch")).toHaveLength(5);
    fireEvent.pointerDown(child.querySelector('.sp-stretch[data-edge="r"]'), { button: 0, clientX: 900, clientY: 400 });
    fireEvent.pointerMove(window, { clientX: 850, clientY: 400 });
    fireEvent.pointerUp(window);
    const saved = JSON.parse(localStorage.getItem("spdpage-proposals-window"));
    expect(saved.width).toBeGreaterThan(0);
    expect(localStorage.getItem("spdpage-settings-side-window")).toBeNull();
    fireEvent.click(within(child).getByRole("button", { name: "Back" }));
    expect(screen.queryByRole("dialog", { name: "Bookmark and widget proposals" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Bookmark and widget proposals: 1" }));
    expect(
      screen.getByRole("dialog", { name: "Bookmark and widget proposals" }).style.getPropertyValue("--sp-panel-w"),
    ).toBe(`${saved.width}px`);
  });

  it("returns to the list on a phone", () => {
    show(false);
    expect(screen.getByRole("dialog").querySelectorAll(".sp-stretch")).toHaveLength(0);
    fireEvent.click(button("Pages for the family"));
    fireEvent.click(button("Add a page"));
    fireEvent.click(button("Back"));
    expect(button("Add a page")).toBeTruthy();
    fireEvent.click(button("Back"));
    expect(button("Notifications")).toBeTruthy();
  });

  it("floats and docks without changing the editor side", () => {
    vi.stubGlobal("PointerEvent", MouseEvent);
    vi.stubGlobal("innerWidth", 1200);
    localStorage.setItem("spdpage-editor-side", "right");
    show();
    const panel = screen.getByRole("dialog");
    const drag = (x) => {
      fireEvent.pointerDown(screen.getByTitle("Drag to move"), { button: 0, clientX: 80, clientY: 20 });
      fireEvent.pointerMove(window, { clientX: x, clientY: 80 });
      fireEvent.pointerUp(window);
    };
    vi.spyOn(panel, "getBoundingClientRect").mockReturnValue({ width: 400, height: 400, left: 0, top: 0 });
    drag(350);
    expect(panel.dataset.side).toBe("none");
    expect(panel.querySelectorAll(".sp-stretch")).toHaveLength(5);
    fireEvent.click(button("Back to the edge"));
    expect(panel.dataset.side).toBe("right");
    expect(panel.querySelectorAll(".sp-stretch")).toHaveLength(0);
    drag(5);
    expect(panel.dataset.side).toBe("left");
    expect(localStorage.getItem("spdpage-settings-side")).toBe("left");
    expect(localStorage.getItem("spdpage-editor-side")).toBe("right");
    drag(window.innerWidth - 1);
    expect(panel.dataset.side).toBe("right");
  });
});
