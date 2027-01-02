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
const forgetStatus = vi.fn();

function show(wide = true, access = "open", pending = 0) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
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
    change: vi.fn(),
    saved: defaults,
    previous: {},
    themes: [],
    uploads: [],
    loadAccess: vi.fn(),
    discard: vi.fn(),
    forgetStatus,
    access,
  };
  const editor = { go: vi.fn(), load: vi.fn(), data: { services: [], bookmarks: [], general: {}, revision: 1 } };
  render(
    <AppearanceContext.Provider value={appearance}>
      <EditorContext.Provider value={editor}>
        <SWRConfig value={{ provider: () => new Map(), fallback: { "/api/spdpage/pages?edit=1": { pages: [] } } }}>
          <AppearancePanel first={wide ? "families" : null} onClose={vi.fn()} />
        </SWRConfig>
      </EditorContext.Provider>
    </AppearanceContext.Provider>,
  );
  return appearance;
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
  it("uses the approved settings categories and order, without the retired notes module", () => {
    show();
    const nav = screen.getByRole("navigation", { name: "Settings" });
    const sections = within(nav).getAllByRole("region");
    expect(sections.map((section) => section.getAttribute("aria-label"))).toEqual([
      "Appearance and use",
      "Automation and notifications",
      "Administration",
      "Information",
    ]);
    expect(
      sections.map((section) =>
        within(section)
          .getAllByRole("button")
          .map((button) => button.textContent.trim()),
      ),
    ).toEqual([
      [
        "Page settings",
        "Theme and wallpaper",
        "Page layout",
        "Language and access",
        "On the phone",
        "Pages for the family",
      ],
      ["Automation", "Bookmark and widget proposals", "Notifications", "Notification settings", "Application updates"],
      ["Configuration files", "Wizard and import", "Backup", "Diagnostics"],
      ["About SPDpage"],
    ]);
  });

  it.each([true, false])("places global chart preferences in page settings (wide=%s)", (wide) => {
    const appearance = show(wide);
    fireEvent.click(button("Page settings"));
    const group = screen.getByRole("group", { name: "Global chart settings" });
    fireEvent.click(within(group).getByRole("button", { name: "Live" }));
    expect(appearance.change).toHaveBeenCalledWith({ hostCharts: "live" });
    fireEvent.change(within(group).getByRole("combobox", { name: "Refresh the readings" }), {
      target: { value: "5" },
    });
    expect(appearance.change).toHaveBeenCalledWith({ hostsEvery: 5 });
    if (!wide) fireEvent.click(button("Back"));
    fireEvent.click(button("Page layout"));
    expect(screen.queryByRole("group", { name: "Global chart settings" })).toBeNull();
  });

  it("does not display global chart preferences without edit access", () => {
    show(true, "locked");
    fireEvent.click(button("Page settings"));
    expect(screen.queryByRole("group", { name: "Global chart settings" })).toBeNull();
  });

  it("keeps the family form and notifications inside settings", () => {
    show();
    fireEvent.click(button("Add a page"));
    expect(screen.getByRole("heading", { name: "Add a page" })).toBeTruthy();
    fireEvent.click(button("Back"));
    expect(button("Add a page")).toBeTruthy();
    fireEvent.click(button("Notification settings"));
    expect(screen.getByText("Alert preferences")).toBeTruthy();
  });

  it("keeps both pages behind edit access", () => {
    show(true, "locked");
    expect(screen.queryByText("Add a page")).toBeNull();
    fireEvent.click(button("Notification settings"));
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

  it("opens proposals inside settings without a second dialog or geometry", async () => {
    show(true, "open", 1);
    const parent = screen.getByRole("dialog", { name: "Settings" });
    fireEvent.click(await screen.findByRole("button", { name: "Bookmark and widget proposals: 1" }));
    const proposals = within(parent).getByRole("region", { name: "Bookmark and widget proposals" });
    expect(parent.dataset.side).toBe("right");
    expect(parent.dataset.page).toBe("discoveryProposals");
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(parent.querySelectorAll(".sp-panel-scroll")).toHaveLength(1);
    const bookmarks = await within(proposals).findByRole("region", { name: "Bookmark proposals" });
    const widgets = within(proposals).getByRole("region", { name: "Widget proposals" });
    expect(bookmarks.compareDocumentPosition(widgets) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(localStorage.getItem("spdpage-proposals-window")).toBeNull();
    const automation = button("Automation");
    expect(automation.querySelector("svg").innerHTML).not.toEqual(
      button("Page settings").querySelector("svg").innerHTML,
    );
    fireEvent.click(automation);
    expect(screen.queryByRole("region", { name: "Bookmark and widget proposals" })).toBeNull();
    expect(parent.dataset.page).toBe("discovery");
  });

  it("returns from proposals to the settings menu on a phone", async () => {
    show(false, "open", 1);
    fireEvent.click(await screen.findByRole("button", { name: "Bookmark and widget proposals: 1" }));
    expect(await screen.findByRole("region", { name: "Bookmark and widget proposals" })).toBeTruthy();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    fireEvent.click(button("Back"));
    expect(await screen.findByRole("button", { name: "Bookmark and widget proposals: 1" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Bookmark and widget proposals" })).toBeNull();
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
