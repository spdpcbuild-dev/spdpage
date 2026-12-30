import { describe, expect, it } from "vitest";

import { answersState, diagnosticReport, portainerState, widgetState } from "./diagnostics";

describe("widget diagnostics", () => {
  it("only warns for a known expiry", () => {
    for (const keyDays of [undefined, null, 8]) expect(widgetState({ ready: true, keyDays })).toBe("ok");
    for (const keyDays of [0, 7]) expect(widgetState({ ready: true, keyDays })).toBe("expiry");
    expect(widgetState({ problem: "key" })).toBe("auth");
  });

  it("distinguishes no data, loading, failures with stale data and recovery", () => {
    expect(widgetState({})).toBe("empty");
    expect(widgetState({ loading: true })).toBe("pending");
    expect(widgetState({ ready: true, error: { status: 401 } })).toBe("auth");
    expect(widgetState({ ready: true, error: new Error("private") })).toBe("down");
    expect(widgetState({ ready: true })).toBe("ok");
  });

  it("requires all three Kubernetes responses and accepts zero", () => {
    expect(portainerState([0, 0, 0])).toBe("ok");
    expect(portainerState([1, undefined, 0])).toBe("pending");
    expect(portainerState([1, { status: 403 }, 0])).toBe("auth");
    expect(portainerState([1, 0, { message: "private" }])).toBe("down");
  });

  it("puts the answers of one tile together", () => {
    const list = Array.isArray;
    expect(
      answersState([
        [{ data: [] }, list],
        [{ data: undefined }, list],
      ]),
    ).toBe("pending");
    expect(
      answersState([
        [{ data: [] }, list],
        [{ data: undefined, isLoading: false }, list],
      ]),
    ).toBe("empty");
    expect(
      answersState([
        [{ data: [] }, list],
        [{ data: {} }, list],
      ]),
    ).toBe("down");
    expect(answersState([[{ data: [], error: { status: 401 } }, list]])).toBe("auth");
    expect(answersState([[{ data: [] }, list]])).toBe("ok");
  });

  it("omits raw errors, URLs, names and backup timestamps", () => {
    const report = diagnosticReport({ user: "private", lastBackup: 12345, url: "private" }, [
      { type: "PSN", state: "down", error: "private", name: "private" },
    ]);
    expect(JSON.parse(JSON.stringify(report))).toEqual({
      backupAvailable: true,
      widgets: [{ type: "PSN", state: "down" }],
    });
  });
});
