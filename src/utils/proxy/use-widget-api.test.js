// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { createElement } from "react";
import { AppearanceContext } from "spdpage/context";
import { MetricHistoryProvider } from "spdpage/extended/metric-context";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useSWR } = vi.hoisted(() => ({ useSWR: vi.fn() }));

vi.mock("swr", () => ({
  default: useSWR,
}));

import useWidgetAPI from "./use-widget-api";

describe("utils/proxy/use-widget-api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("formats the proxy url and passes refreshInterval when provided in options", () => {
    useSWR.mockReturnValue({ data: { ok: true }, error: undefined, mutate: "m" });

    const widget = { service_group: "g", service_name: "s", index: 0 };
    const {
      result: { current: result },
    } = renderHook(() => useWidgetAPI(widget, "status", { refreshInterval: 123, foo: "bar" }));

    expect(useSWR).toHaveBeenCalledWith(
      expect.stringContaining("/api/services/proxy?"),
      expect.objectContaining({ refreshInterval: 123 }),
    );
    expect(result.data).toEqual({ ok: true });
    expect(result.error).toBeUndefined();
    expect(result.mutate).toBe("m");
  });

  it("passes additional SWR configuration separately from the proxy query", () => {
    useSWR.mockReturnValue({ data: undefined, error: undefined, mutate: vi.fn() });

    const widget = { service_group: "g", service_name: "s", index: 0 };
    const onSuccess = vi.fn();
    renderHook(() => useWidgetAPI(widget, "status", { refreshInterval: 123 }, { onSuccess }));

    const [url, config] = useSWR.mock.calls[0];
    expect(url).not.toContain("onSuccess");
    expect(config).toEqual({ refreshInterval: 123, onSuccess });
  });

  it("returns data.error as the top-level error", () => {
    const dataError = { message: "nope" };
    useSWR.mockReturnValue({ data: { error: dataError }, error: undefined, mutate: vi.fn() });

    const widget = { service_group: "g", service_name: "s", index: 0 };
    const {
      result: { current: result },
    } = renderHook(() => useWidgetAPI(widget, "status", {}));

    expect(result.error).toBe(dataError);
  });

  it("retains HTTP status for monitored widgets without exposing the raw response", async () => {
    useSWR.mockReturnValue({});
    const request = vi.fn().mockResolvedValue({ ok: false, status: 403, json: vi.fn() });
    vi.stubGlobal("fetch", request);
    try {
      renderHook(() =>
        useWidgetAPI({ service_group: "g", service_name: "s", index: 0 }, "status", {}, { diagnosticRevision: "rev" }),
      );
      const [url, config] = useSWR.mock.calls[0];
      expect(url).toContain("diagRevision=rev");
      expect(await config.fetcher(url)).toEqual({ error: { status: 403 } });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("disables the request when endpoint is an empty string", () => {
    useSWR.mockReturnValue({ data: undefined, error: undefined, mutate: vi.fn() });

    const widget = { service_group: "g", service_name: "s", index: 0 };
    renderHook(() => useWidgetAPI(widget, ""));

    expect(useSWR).toHaveBeenCalledWith(null, {});
  });
});

it("uses the global cadence for enabled observed metric charts without an extra SWR request", () => {
  useSWR.mockReturnValue({ data: { ok: true } });
  const widget = { type: "argocd", service_group: "g", service_name: "s", metricHistory: "argocd.apps" };
  const wrapper = ({ children }) =>
    createElement(
      AppearanceContext.Provider,
      { value: { appearance: { hostCharts: "live", hostsEvery: 4 } } },
      createElement(MetricHistoryProvider, { widget }, children),
    );
  renderHook(() => useWidgetAPI(widget, "applications", { refreshInterval: 60_000 }), { wrapper });
  expect(useSWR).toHaveBeenLastCalledWith(
    expect.stringContaining("/api/services/proxy?"),
    expect.objectContaining({ refreshInterval: 4000 }),
  );
});
