// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("components/services/item", () => ({ default: ({ service }) => <li>{service.name}</li> }));
vi.mock("components/bookmarks/group", () => ({ default: ({ bookmarks }) => <div>{bookmarks.name}</div> }));
vi.mock("components/resolvedicon", () => ({ default: () => <i /> }));

import { AppearanceContext } from "../context";
import Sections from "./sections";

const groups = [
  { name: "Media", services: [{ name: "Plex" }], groups: [] },
  {
    name: "Network",
    services: [],
    groups: [{ name: "Inner", services: [{ name: "AdGuard" }], groups: [] }],
  },
  { name: "Links", bookmarks: [{ name: "GitHub" }] },
];

const show = (settings = {}, bookmarks = "menu") =>
  render(
    <AppearanceContext.Provider value={{ active: true, appearance: { bookmarks } }}>
      <Sections groups={groups} settings={settings} />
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

  it("respects disableCollapse and header: false", () => {
    const { container } = show({ disableCollapse: true, layout: { Media: { header: false } } });
    expect(container.querySelector(".sp-chips")).toBeNull();
    expect(container.querySelectorAll(".sp-section h2")).toHaveLength(1);
  });

  it("can keep bookmarks as sections", () => {
    show({}, "sections");
    expect(screen.getByText("Links")).toBeTruthy();
  });
});
