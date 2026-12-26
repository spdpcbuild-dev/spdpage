// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { request } from "../context";
import DiscoveryView from "./discovery-view";

vi.mock("../context", () => ({ request: vi.fn() }));
vi.mock("../editor-context", () => ({ useEditor: () => ({}) }));
vi.mock("../text", () => ({ default: () => (key) => key }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function show(configured, enabled) {
  request.mockResolvedValue({
    ok: true,
    data: {
      configured,
      settings: {
        enabled,
        minutes: 5,
        bookmarks: true,
        addHours: 0,
        group: "Lab",
        widgets: "off",
        widgetGroup: "",
        notifyUrl: "",
        cleanup: false,
        cleanupHours: 168,
      },
      pending: [],
      conversions: [],
      notices: [],
      archive: [],
      history: [],
    },
  });
  render(<DiscoveryView />);
  return screen.findByRole("checkbox", { name: "discovery_enabled" });
}

it("explains why a source is needed and prevents scans without it", async () => {
  const checkbox = await show(false, false);
  expect(checkbox.disabled).toBe(true);
  expect(document.getElementById(checkbox.getAttribute("aria-describedby")).textContent).toBe("discoveryNoSource");
  expect(screen.getByText("discoveryScan").disabled).toBe(true);
});

it("allows switching off a previously enabled scan if the mount setting is gone", async () => {
  const checkbox = await show(false, true);
  expect(screen.getByText("discoveryScan").disabled).toBe(true);
  fireEvent.click(checkbox);
  expect(checkbox.checked).toBe(false);
  expect(checkbox.disabled).toBe(true);
});

it("allows enabling scans when Caddy is configured", async () => {
  const checkbox = await show(true, false);
  expect(screen.queryByText("discoveryNoSource")).toBeNull();
  fireEvent.click(checkbox);
  expect(checkbox.checked).toBe(true);
});
