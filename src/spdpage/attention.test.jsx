// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { due, hostReports, remember, rowsOf, useWidgetAttention } from "./attention";
import Attention from "./components/attention";
import { attentionKinds, normalizeAppearance } from "./defaults";

const MINUTE = 60_000;
const look = vi.hoisted(() => ({}));
vi.mock("./text", () => ({ default: () => Object.assign((key) => key, { language: "en" }) }));
vi.mock("./context", () => ({ useAppearance: () => ({ active: true, appearance: look }) }));
beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(look, { attentionAbout: attentionKinds, attentionAfter: 30 });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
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
    expect(normalizeAppearance({ attentionAfter: "60" }).attentionAfter).toBe(60);
    expect(normalizeAppearance({ attentionAfter: 7 }).attentionAfter).toBe(30);
  });
});
