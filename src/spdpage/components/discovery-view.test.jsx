// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { request } from "../context";
import DiscoveryView, { DiscoveryProposals } from "./discovery-view";

vi.mock("../context", () => ({ request: vi.fn() }));
const editor = vi.hoisted(() => ({ load: vi.fn(), openBookmark: vi.fn(), refreshPage: vi.fn() }));
vi.mock("../editor-context", () => ({ useEditor: () => editor }));
vi.mock("../text", () => ({ default: () => (key) => key }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function show(configured, enabled, last, extra = {}, onPending, proposals = false) {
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
  if (proposals) {
    render(<DiscoveryProposals onPending={onPending} />);
    return screen.findByRole("region", { name: "discoveryBookmarkProposals" });
  }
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

it("shows actionable applications on their own settings page and disables unavailable entries", async () => {
  const count = vi.fn();
  const pending = [
    { id: "a", dns: "new.local", address: "10.0.0.5:8080", available: true, baseline: true },
    { id: "b", dns: "unreachable.local", address: "10.0.0.6:8080", available: false },
  ];
  const section = await show(true, true, undefined, { pending }, count, true);
  expect(section.classList.contains("sp-discovery-action-section")).toBe(true);
  expect(within(section).getByText("2").className).toBe("sp-discovery-count");
  expect(screen.queryByRole("switch", { name: "discovery_enabled" })).toBeNull();
  expect(within(section).getByText("new.local")).toBeTruthy();
  expect(within(section).getByRole("button", { name: "discoveryAddAll" })).toBeTruthy();
  const buttons = within(section).getAllByRole("button", { name: "discoveryAdd" });
  expect(buttons[0].disabled).toBe(false);
  expect(buttons[1].disabled).toBe(true);
  await waitFor(() => expect(count).toHaveBeenLastCalledWith(2));

  const first = await request.mock.results[0].value;
  request.mockResolvedValue({ ok: true, data: { ...first.data, pending: [] } });
  fireEvent.click(buttons[0]);
  await waitFor(() => expect(screen.queryByText("new.local")).toBeNull());
  const call = request.mock.calls.find(([, options]) => options?.method === "POST");
  expect(JSON.parse(call[1].body)).toMatchObject({ action: "add", id: "a" });
  expect(editor.refreshPage).toHaveBeenCalled();
  await waitFor(() => expect(count).toHaveBeenLastCalledWith(0));
});

it("separates settings and proposal lists, excludes retired DNS and counts active widgets", async () => {
  const count = vi.fn();
  const extra = {
    conversions: [{ id: "a", name: "Cockpit", dns: "cockpit.local", group: "Lab", kind: "bookmarks" }],
    pending: [{ id: "a", dns: "existing-route.local", address: "10.0.0.2:90", available: true }],
    notices: [
      { id: "a", name: "Previously added", group: "Lab" },
      { id: "b", name: "New service", group: "Lab", proposal: { type: "portainer", url: "http://portainer.local" } },
    ],
  };
  await show(true, true, undefined, extra, count);
  expect(screen.queryByRole("region", { name: "discoveryBookmarkProposals" })).toBeNull();
  expect(screen.queryByText("Cockpit")).toBeNull();
  expect(screen.queryByText("discoveryAdded: Previously added · Lab")).toBeNull();
  expect(screen.queryByText("discoveryChangeGroup")).toBeNull();
  await waitFor(() => expect(count).toHaveBeenLastCalledWith(2));
  cleanup();
  await show(true, true, undefined, extra, count, true);
  expect(screen.getByRole("region", { name: "discoveryWidgetProposals" })).toBeTruthy();
  expect(screen.getByText("existing-route.local")).toBeTruthy();
  expect(screen.getByText("New service")).toBeTruthy();
  expect(screen.queryByText("Cockpit")).toBeNull();
  expect(screen.queryByText("Previously added")).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByRole("region", { name: "discoveryProposals" }).querySelectorAll(".sp-panel-scroll")).toHaveLength(
    0,
  );
  await waitFor(() => expect(count).toHaveBeenLastCalledWith(2));
});
