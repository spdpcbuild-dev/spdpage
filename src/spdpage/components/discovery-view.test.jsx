// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { request } from "../context";
import DiscoveryView from "./discovery-view";

vi.mock("../context", () => ({ request: vi.fn() }));
vi.mock("../editor-context", () => ({ useEditor: () => ({ load: vi.fn(), openBookmark: vi.fn() }) }));
vi.mock("../text", () => ({ default: () => (key) => key }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function show(configured, enabled, last, extra = {}, onPending) {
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
      ...extra,
    },
  });
  render(<DiscoveryView onPending={onPending} />);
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

it("puts actionable applications before settings, displays their count and keeps unavailable entries disabled", async () => {
  const count = vi.fn();
  const pending = [
    { id: "a", dns: "new.local", address: "10.0.0.5:8080", available: true, baseline: true },
    { id: "b", dns: "unreachable.local", address: "10.0.0.6:8080", available: false },
  ];
  const toggle = await show(true, true, undefined, { pending }, count);
  const section = screen.getByRole("region", { name: "discoveryPending" });
  expect(section.classList.contains("sp-discovery-action-section")).toBe(true);
  expect(within(section).getByText("2").className).toBe("sp-discovery-count");
  expect(section.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(section).getByText("new.local")).toBeTruthy();
  expect(within(section).getByRole("button", { name: "discoveryAddAll" })).toBeTruthy();
  const buttons = within(section).getAllByRole("button", { name: "discoveryAdd" });
  expect(buttons[0].disabled).toBe(false);
  expect(buttons[1].disabled).toBe(true);
  expect(count).toHaveBeenLastCalledWith(2);

  const first = await request.mock.results[0].value;
  request.mockResolvedValue({ ok: true, data: { ...first.data, pending: [] } });
  fireEvent.click(buttons[0]);
  await waitFor(() => expect(screen.queryByRole("region", { name: "discoveryPending" })).toBeNull());
  expect(JSON.parse(request.mock.calls[1][1].body)).toMatchObject({ action: "add", id: "a" });
  expect(count).toHaveBeenLastCalledWith(0);
});

it("distinguishes actionable DNS and widget proposals from completed notifications", async () => {
  await show(true, true, undefined, {
    conversions: [{ id: "a", name: "Cockpit", dns: "cockpit.local", group: "Lab", kind: "bookmarks" }],
    notices: [
      { id: "a", name: "Previously added", group: "Lab" },
      { id: "b", name: "New service", group: "Lab", proposal: { type: "portainer", url: "http://portainer.local" } },
    ],
  });
  const dns = screen.getByRole("region", { name: "discoveryConversions" });
  expect(within(dns).getByText("1")).toBeTruthy();
  expect(within(dns).getByText("Cockpit")).toBeTruthy();
  expect(
    screen
      .getByText("discoveryAdded: Previously added · Lab")
      .closest(".sp-help")
      .querySelector(".sp-discovery-widget-proposal"),
  ).toBeNull();
  expect(
    screen
      .getByText("discoveryAdded: New service · Lab")
      .closest(".sp-help")
      .querySelector(".sp-discovery-widget-proposal"),
  ).toBeTruthy();
});
