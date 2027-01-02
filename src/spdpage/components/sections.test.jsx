// @vitest-environment jsdom

import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("components/services/item", () => ({ default: ({ service }) => <li>{service.name}</li> }));
vi.mock("components/bookmarks/list", () => ({
  default: ({ bookmarks, edit }) =>
    bookmarks.map((item) => (
      <div key={item.name} data-bookmark-editing={String(edit?.editing)}>
        {item.name}
      </div>
    )),
}));
vi.mock("components/resolvedicon", () => ({ default: () => <i /> }));

import { AppearanceContext } from "../context";
import { EditorContext } from "../editor-context";
import Sections from "./sections";

const groups = [
  { name: "Media", services: [{ name: "Plex" }], groups: [] },
  {
    name: "Network",
    services: [],
    groups: [{ name: "Inner", services: [{ name: "AdGuard" }], groups: [] }],
  },
  { name: "Links", bookmarks: [{ name: "GitHub", href: "https://github.com" }] },
];

const show = (settings = {}, bookmarks = "above", linksView = "small") =>
  render(
    <AppearanceContext.Provider value={{ active: true, appearance: { bookmarks, linksView } }}>
      <Sections groups={groups} bookmarks={[groups[2]]} settings={settings} />
    </AppearanceContext.Provider>,
  );

describe("Sections", () => {
  beforeEach(() => localStorage.clear());

  it("shows services and nested groups", () => {
    show();
    expect(screen.getByText("Plex")).toBeTruthy();
    expect(screen.getByText("AdGuard")).toBeTruthy();
    expect(screen.queryByText("Links")).toBeNull();
  });

  it("omits a hidden section including its children and mobile fold switch without affecting bookmarks", () => {
    const settings = {
      layout: { Network: { hideOnHome: true }, Media: { hideOnHome: false }, Links: { hideOnHome: true } },
    };
    const first = show(settings, "bottom");
    expect(first.container.querySelector('[data-group="Network"]')).toBeNull();
    expect(screen.queryByText("AdGuard")).toBeNull();
    expect(screen.queryByRole("switch", { name: "Network" })).toBeNull();
    expect(screen.getByText("Plex")).toBeTruthy();
    expect(screen.getByText("GitHub")).toBeTruthy();
    expect(first.container.querySelectorAll(".sp-section")).toHaveLength(2);
    first.unmount();
    show({ layout: { Network: { hideOnHome: false } } });
    expect(screen.getByText("AdGuard")).toBeTruthy();
  });

  it("does not allow collapse state in local storage to reveal a hidden section", () => {
    localStorage.setItem("spdpage-sections", JSON.stringify({ Network: true }));
    const { container } = show({ layout: { Network: { hideOnHome: true } } });
    expect(screen.queryByText("AdGuard")).toBeNull();
    expect(container.querySelector(".sp-switches")).toBeNull();
    expect(container.querySelectorAll(".sp-section")).toHaveLength(1);
  });

  it("follows initiallyCollapsed and remembers a change", () => {
    const settings = { layout: { Media: { initiallyCollapsed: true } } };
    const first = show(settings);
    expect(screen.queryByText("Plex")).toBeNull();
    fireEvent.click(first.container.querySelector("h2 button"));
    expect(screen.getByText("Plex")).toBeTruthy();
    first.unmount();
    show(settings);
    expect(screen.getByText("Plex")).toBeTruthy();
  });

  it("folds a section with its switch", () => {
    const { container } = show();
    const media = screen.getByRole("switch", { name: "Media" });
    expect(media.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(media);
    expect(screen.queryByText("Plex")).toBeNull();
    expect(container.querySelector(".sp-switches > button .sp-count").textContent).toBe("1/2");
  });

  it("hides only the switch panel while headers keep folding sections", () => {
    const { container } = show({ hideSectionSwitches: true }, "bottom");
    expect(container.querySelector(".sp-switches")).toBeNull();
    const media = container.querySelector('[data-group="Media"] h2 button');
    expect(media).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(media);
    expect(screen.queryByText("Plex")).toBeNull();
    expect(media).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(media);
    expect(screen.getByText("Plex")).toBeTruthy();
    expect(screen.getByText("GitHub")).toBeTruthy();
  });

  it("preserves remembered folds when selecting always expanded and returning to either collapsible mode", () => {
    const body = (settings) => (
      <AppearanceContext.Provider value={{ active: true, appearance: { bookmarks: "bottom", linksView: "small" } }}>
        <Sections groups={groups} bookmarks={[groups[2]]} settings={settings} />
      </AppearanceContext.Provider>
    );
    const { container, rerender } = render(body({}));
    const mediaHeader = () => container.querySelector('[data-group="Media"] h2 button');
    fireEvent.click(mediaHeader());
    expect(screen.queryByText("Plex")).toBeNull();
    const stored = localStorage.getItem("spdpage-sections");
    rerender(body({ disableCollapse: true }));
    expect(container.querySelector(".sp-switches")).toBeNull();
    expect(mediaHeader()).toBeDisabled();
    expect(mediaHeader()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Plex")).toBeTruthy();
    expect(screen.getByText("AdGuard")).toBeTruthy();
    expect(screen.getByText("GitHub")).toBeTruthy();
    expect(localStorage.getItem("spdpage-sections")).toBe(stored);
    rerender(body({ hideSectionSwitches: true }));
    expect(mediaHeader()).not.toBeDisabled();
    expect(mediaHeader()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Plex")).toBeNull();
    rerender(body({}));
    expect(container.querySelector(".sp-switches")).toBeTruthy();
    expect(mediaHeader()).toHaveAttribute("aria-expanded", "false");
  });

  it("respects disableCollapse and header: false", () => {
    const { container } = show({ disableCollapse: true, layout: { Media: { header: false } } });
    expect(container.querySelector(".sp-switches")).toBeNull();
    expect(container.querySelectorAll(".sp-section h2")).toHaveLength(1);
  });

  it("shows classic bookmarks after all services", () => {
    const { container } = show({}, "bottom");
    const names = [...container.querySelectorAll("h2 button > span:first-child")].map((item) => item.textContent);
    expect(names).toEqual(["Media", "Network", "Links"]);
    expect(screen.getByText("GitHub")).toBeTruthy();
  });

  it("shares one standalone bookmark switch across all bottom groups, without editing services", () => {
    const second = { name: "Other", bookmarks: [{ name: "Radio", href: "https://radio.example.test" }] };
    const { container } = render(
      <AppearanceContext.Provider value={{ active: true, appearance: { bookmarks: "bottom", linksView: "single" } }}>
        <EditorContext.Provider value={{ access: "open", editing: false }}>
          <Sections groups={[...groups, second]} bookmarks={[groups[2], second]} settings={{}} />
        </EditorContext.Provider>
      </AppearanceContext.Provider>,
    );
    const controls = screen.getAllByRole("switch", { name: "Edit bookmarks" });
    expect(controls).toHaveLength(1);
    fireEvent.click(controls[0]);
    expect(screen.getByText("GitHub").dataset.bookmarkEditing).toBe("true");
    expect(screen.getByText("Radio").dataset.bookmarkEditing).toBe("true");
    expect(container.querySelector(".sp-content").dataset.editing).toBe("false");
    fireEvent.click(controls[0]);
    expect(screen.getByText("GitHub").dataset.bookmarkEditing).toBe("false");
    expect(screen.getByText("Radio").dataset.bookmarkEditing).toBe("false");
  });

  it("shows links below the hosts as buttons with a list that folds after a click", () => {
    vi.useFakeTimers();
    const { container } = show({}, "below", "large");
    expect(container.querySelectorAll(".sp-section")).toHaveLength(2);
    fireEvent.click(container.querySelector(".sp-links-below button"));
    fireEvent.click(screen.getByText("GitHub"));
    act(() => vi.runAllTimers());
    expect(screen.queryByText("GitHub")).toBeNull();
    vi.useRealTimers();
  });
});
