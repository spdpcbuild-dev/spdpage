// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { due, hostReports, remember, rowsOf, useAttention, useWidgetAttention } from "./attention";
import Attention from "./components/attention";
import { attentionKinds, newsKinds, normalizeAppearance } from "./defaults";

const MINUTE = 60_000;
const look = vi.hoisted(() => ({}));
const told = vi.hoisted(() => ({}));
vi.mock("swr", () => ({ default: (key) => ({ data: key?.includes("/news?") ? told : undefined }) }));
vi.mock("./text", () => ({ default: () => Object.assign((key) => key, { language: "en" }) }));
vi.mock("./context", () => ({ useAppearance: () => ({ active: true, appearance: look, alertMinutes: 30 }) }));
beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(look, { attention: "show", attentionAbout: attentionKinds, news: "hide", newsAbout: newsKinds });
  told.news = undefined;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function Tile({ name, state, reasons, quiet }) {
  useWidgetAttention({ service_group: "G", service_name: name, hide_errors: quiet }, state, reasons);
  return null;
}
const page = (tiles, hosts) => (
  <>
    {tiles.map((tile) => (
      <Tile key={tile.name} {...tile} />
    ))}
    <Attention hosts={hosts} />
  </>
);
const mark = () => screen.queryByRole("button", { name: /^attention:/ });
const wait = (minutes) => act(() => vi.advanceTimersByTime(minutes * MINUTE));
const requests = (value) => ({
  name: "Seerr",
  state: "ok",
  reasons: [{ about: "requests", text: "ext_pending", value }],
});

describe("what needs attention", () => {
  it("stays quiet about a short break and counts afresh after it", () => {
    const { rerender } = render(page([{ name: "PSN", state: "down" }]));
    wait(20);
    expect(mark()).toBeNull();
    rerender(page([{ name: "PSN", state: "ok" }]));
    rerender(page([{ name: "PSN", state: "down" }]));
    wait(20);
    expect(mark()).toBeNull();
    wait(11);
    expect(mark()).toBeTruthy();
    rerender(page([{ name: "PSN", state: "ok" }]));
    expect(mark()).toBeNull();
  });

  it("shows news since the last visit apart from what needs attention", () => {
    look.news = "show";
    localStorage.setItem("spdpage-visit", JSON.stringify({ seen: Date.now() - 300 * MINUTE }));
    told.news = [
      { kind: "downloads", group: "G", name: "Sonarr", what: "episodes", count: 3 },
      { kind: "updates", group: "G", name: "Radarr", version: "5.2" },
    ];
    const { rerender } = render(page([]));
    // News alone is quiet and has no pages to choose from.
    expect(mark()).toBeNull();
    const quiet = screen.getByRole("button", { name: "news: 2" });
    expect(quiet.dataset.quiet).toBe("true");
    fireEvent.click(quiet);
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.getByText("news_episodes: 3")).toBeTruthy();
    fireEvent.click(quiet);

    Element.prototype.scrollTo = vi.fn();
    window.matchMedia = () => ({ matches: true });
    rerender(page([requests(1)]));
    fireEvent.click(mark());
    expect(screen.getAllByRole("tab").map(({ ariaSelected }) => ariaSelected)).toEqual(["true", "false"]);
    fireEvent.click(screen.getByRole("tab", { name: /^news/ }));
    // The bin clears only the page in view.
    fireEvent.click(screen.getByRole("button", { name: "attentionClear" }));
    expect(screen.queryByText("newerVersion 5.2")).toBeNull();
    expect(screen.getByText("Seerr")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("spdpage-visit")).cleared).toHaveLength(2);
  });

  it("clears the same trouble from every source at once", () => {
    const Two = () => {
      useAttention("site", "G", "App", true, [{ about: "apps", text: "diag_down" }]);
      useAttention("uptime", "G", "App", true, [{ about: "apps", text: "diag_down", minutes: 40 }]);
      return <Attention />;
    };
    render(<Two />);
    fireEvent.click(mark());
    fireEvent.click(screen.getByRole("button", { name: "attentionClear" }));
    wait(60);
    expect(mark()).toBeNull();
  });

  it("does not count time when nobody watched, nor take loading for the end", () => {
    const report = { key: "a", facts: [{ id: "ab", about: "apps" }] };
    let ledger = remember({}, [report], 0);
    ledger = remember(ledger, [report], 5 * MINUTE);
    ledger = remember(ledger, [report], 300 * MINUTE);
    expect(ledger.ab.time).toBe(5 * MINUTE);
    expect(remember(ledger, [], 301 * MINUTE)).toEqual(ledger);
    expect(remember(ledger, [{ key: "a", facts: [] }], 301 * MINUTE)).toEqual({});
  });

  it("unfolds the shade, clears one or all and brings a cleared problem back only when it happens again", () => {
    const hosts = [{ name: "A", online: true, problems: [{ event: "disk", disk: "Films", value: 93, minutes: 0 }] }];
    const { rerender } = render(page([requests(2)], hosts));
    expect(screen.queryByText("Seerr")).toBeNull();
    fireEvent.click(mark());
    expect(screen.getByText("attentionDisk: Films 93%")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "attentionClearOne: A" }));
    expect(screen.queryByText("A")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "attentionClear" }));
    expect(mark()).toBeNull();
    // the same after a while, also with a fuller disk
    hosts[0].problems[0].value = 94;
    rerender(page([requests(2)], [...hosts]));
    wait(60);
    expect(mark()).toBeNull();
    // one more request is news
    rerender(page([requests(3)], hosts));
    expect(mark().getAttribute("aria-label")).toBe("attention: 1");
    // over and again
    rerender(page([], [{ ...hosts[0], problems: [] }]));
    rerender(page([], hosts));
    expect(mark()).toBeTruthy();
  });

  it("keeps cleared warnings of a host that is off for now", () => {
    const disk = { name: "A", online: true, problems: [{ event: "disk", disk: "D", value: 90, minutes: 0 }] };
    const ledger = remember({}, hostReports([disk]), 0);
    const [id] = Object.keys(ledger);
    ledger[id].cleared = 0;
    const off = hostReports([{ name: "A", online: false, problems: [{ event: "offline", minutes: 40 }] }]);
    const later = remember(ledger, off, MINUTE);
    expect(later[id].cleared).toBe(0);
    expect(due(later, off, { about: ["offline"], after: 30 })).toHaveLength(1);
    expect(due(later, off, { about: ["offline"], after: 60 })).toHaveLength(0);
    expect(hostReports([{ name: "A", online: true }])).toEqual([]);
  });

  it("puts reasons of one tile in one row and respects tiles that hide errors", () => {
    const fact = { group: "G", name: "Plex", text: "diag_down" };
    const rows = rowsOf([
      { ...fact, id: "1" },
      { ...fact, id: "2" },
      { ...fact, id: "3", group: "H" },
    ]);
    expect(rows.map(({ group, reasons, facts }) => [group, reasons.length, facts])).toEqual([
      ["G", 1, ["1", "2"]],
      ["H", 1, ["3"]],
    ]);
    render(page([{ name: "Plex", state: "down", quiet: true }]));
    wait(60);
    expect(mark()).toBeNull();
  });

  it("keeps to the kinds chosen in the settings", () => {
    look.attentionAbout = ["cpu"];
    const problems = [
      { event: "cpu", value: 97, minutes: 31 },
      { event: "ram", value: 97, minutes: 31 },
    ];
    render(page([requests(1)], [{ name: "A", online: true, problems }]));
    fireEvent.click(mark());
    expect(screen.getByText("alertOn_cpu: 97%")).toBeTruthy();
    expect(screen.queryByText("alertOn_ram: 97%")).toBeNull();
    expect(screen.queryByText("Seerr")).toBeNull();
    const saved = (attentionAbout) => normalizeAppearance({ attentionAbout }).attentionAbout;
    expect(saved(["disk", "x"])).toEqual(["disk"]);
    expect(saved("x")).not.toContain("cpu");
    expect(saved(["hosts", "apps"])).toEqual(["apps", "widgets", "offline", "temperature", "disk", "smart"]);
  });
});
