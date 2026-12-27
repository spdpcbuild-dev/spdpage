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

async function show(configured, enabled, last) {
  request.mockResolvedValue({
    ok: true,
    data: {
      configured,
      last,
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
  return screen.findByRole("switch", { name: "discovery_enabled" });
}

it("explains why a source is needed and prevents scans without it", async () => {
  const toggle = await show(false, false);
  expect(toggle.disabled).toBe(true);
  expect(document.getElementById(toggle.getAttribute("aria-describedby")).textContent).toBe("discoveryNoSource");
  expect(screen.getByText("discoveryScan").disabled).toBe(true);
});

it("allows switching off a previously enabled scan if the mount setting is gone", async () => {
  const toggle = await show(false, true);
  expect(screen.getByText("discoveryScan").disabled).toBe(true);
  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-checked")).toBe("false");
  expect(toggle.disabled).toBe(true);
});

it("allows enabling scans when Caddy is configured", async () => {
  const toggle = await show(true, false);
  expect(screen.queryByText("discoveryNoSource")).toBeNull();
  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-checked")).toBe("true");
});

it("highlights read permission errors without disabling a retry", async () => {
  await show(true, true, { at: Date.now(), status: "sourceDenied" });
  const status = screen.getByRole("status");
  expect(status.textContent).toContain("discovery_sourceDenied");
  expect(status.classList.contains("sp-alert")).toBe(true);
  expect(screen.getByText("discoveryScan").disabled).toBe(false);
});
