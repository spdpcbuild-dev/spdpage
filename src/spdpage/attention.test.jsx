// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { hostReasons, rowsOf, useWidgetAttention } from "./attention";
import Attention from "./components/attention";
import { normalizeAppearance } from "./defaults";

const look = vi.hoisted(() => ({ attentionAbout: ["apps", "hosts", "downloads", "requests"] }));
vi.mock("./text", () => ({ default: () => Object.assign((key) => key, { language: "en" }) }));
vi.mock("./context", () => ({ useAppearance: () => ({ active: true, appearance: look }) }));
afterEach(cleanup);

const host = (more) => ({
  name: "A",
  online: true,
  temperature: 40,
  warnTemperature: 90,
  warnDisk: 85,
  disks: [],
  ...more,
});
function Tile({ name, reasons, quiet }) {
  useWidgetAttention({ service_group: "G", service_name: name, hide_errors: quiet }, reasons);
  return null;
}

describe("what needs attention", () => {
  it("finds problems of hosts and nothing on healthy ones", () => {
    expect(hostReasons([host()])).toEqual([]);
    expect(hostReasons(undefined)).toEqual([]);
    expect(hostReasons([host({ online: false, disks: [{ name: "D", used: 9, total: 9 }] })])).toEqual([
      { kind: "bad", text: "offlineHost", value: undefined, host: "A" },
    ]);
    const list = hostReasons([
      host({
        temperature: 91.4,
        disks: [{ name: "Films", used: 86, total: 100 }, { name: "Empty" }],
        smart: {
          drives: [
            { level: "fail", name: "sda" },
            { level: "ok", name: "sdb" },
          ],
        },
      }),
    ]);
    expect(list.map(({ kind, text, value }) => [kind, text, value])).toEqual([
      ["wait", "temperature", "91°C"],
      ["wait", "attentionDisk", "Films 86%"],
      ["bad", "drive_fail", "sda"],
    ]);
  });

  it("puts reasons of one tile in one row, the worst first", () => {
    const rows = rowsOf([
      { group: "G", name: "Seerr", kind: "wait", text: "ext_pending", value: 2 },
      { group: "G", name: "Plex", kind: "bad", text: "diag_down" },
      { group: "G", name: "Plex", kind: "bad", text: "diag_down" },
      { group: "H", name: "Plex", kind: "wait", text: "diag_expiry" },
    ]);
    expect(rows.map(({ group, name, reasons }) => [group, name, reasons.length])).toEqual([
      ["G", "Plex", 1],
      ["G", "Seerr", 1],
      ["H", "Plex", 1],
    ]);
  });

  it("shows only the mark until it is pressed and goes away with the last problem", () => {
    const down = [{ kind: "bad", text: "diag_down" }];
    const page = (reasons, quiet) => (
      <>
        <Tile name="Sonarr" reasons={reasons} quiet={quiet} />
        <Attention hosts={[]} />
      </>
    );
    const { rerender } = render(page(down));
    const mark = screen.getByRole("button", { name: "attention: 1" });
    expect(screen.queryByText("Sonarr")).toBeNull();
    fireEvent.click(mark);
    expect(screen.getByText("Sonarr")).toBeTruthy();
    expect(screen.getByText("diag_down")).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByText("Sonarr")).toBeNull();
    act(() => rerender(page(down, true)));
    expect(screen.queryByRole("button")).toBeNull();
    act(() => rerender(page(down)));
    expect(screen.getByRole("button")).toBeTruthy();
    act(() => rerender(page([])));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps to the kinds chosen in the settings", () => {
    look.attentionAbout = ["requests"];
    render(
      <>
        <Tile name="Sonarr" reasons={[{ kind: "wait", text: "attentionStuck" }]} />
        <Tile name="Seerr" reasons={[{ kind: "wait", text: "ext_pending", value: 3 }]} />
        <Attention hosts={[host({ online: false })]} />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "attention: 1" }));
    expect(screen.getByText("ext_pending: 3")).toBeTruthy();
    expect(normalizeAppearance({ attentionAbout: ["hosts", "x"] }).attentionAbout).toEqual(["hosts"]);
    expect(normalizeAppearance({ attentionAbout: "x" }).attentionAbout).toHaveLength(4);
  });
});
