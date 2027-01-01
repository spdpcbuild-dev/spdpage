// @vitest-environment jsdom
import { readFileSync } from "node:fs";

import { screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import HBM from "widgets/hbm/component";

import { renderWithProviders } from "test-utils/render-with-providers";

import { hasExtended, isExtended } from "./kinds";
import { MetricHistoryProvider, useMetricHistory } from "./metric-context";
import { hasMetricHistory, metricFields, selectMetric, selectedMetrics } from "./metric-history";
import MetricHistory from "./metric-view";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

const summary = { passed: 41, warning: 1, failed: 3, alarms: 2, hosts: 2, queued: 0, schedules: 6, days: 7 };
const fields = ["passed", "warning", "failed", "alarms", "hosts", "queued", "schedules"];
const selection = fields.map((field) => `hbm.${field}`).join(",");

function Probe() {
  const { history } = useMetricHistory();
  return (
    <output data-testid="observed">
      {JSON.stringify(Object.fromEntries(Object.entries(history).map(([id, samples]) => [id, samples.at(-1)?.value])))}
    </output>
  );
}
function Example({ widget }) {
  return (
    <MetricHistoryProvider widget={widget}>
      <HBM service={{ widget }} />
      <MetricHistory widget={widget} />
      <Probe />
    </MetricHistoryProvider>
  );
}

afterEach(() => vi.clearAllMocks());

it("offers seven optional charts, never changes the default compact selection and excludes arbitrary fields", () => {
  expect(hasExtended("hbm")).toBe(true);
  expect(isExtended({ type: "hbm" })).toBe(false);
  expect(Object.keys(metricFields.hbm)).toEqual(fields.map((id) => `hbm.${id}`));
  expect(selectedMetrics("hbm", "hbm.passed,hbm.hosts,days,hbm.secret")).toEqual(["hbm.passed", "hbm.hosts"]);
  expect(selectMetric("hbm", "hbm.passed", "hbm.passed", false)).toBe("none");
  expect(hasMetricHistory("prometheusmetric")).toBe(false);
});

it.each(["en", "pl", "de", "es", "fr", "it"])("has complete HBM chart labels in %s", (language) => {
  const catalogue = JSON.parse(readFileSync(`public/locales/${language}/common.json`, "utf8"));
  for (const id of fields) {
    expect(catalogue.hbm[id]).toBeTypeOf("string");
    expect(catalogue.hbm[id].trim()).not.toBe("");
  }
});

it("observes exactly seven real numeric counters using the existing summary request, including a reported zero", () => {
  useWidgetAPI.mockReturnValue({ data: summary, error: undefined });
  const widget = { type: "hbm", extended: true, metricHistory: selection };
  const { container } = renderWithProviders(<Example widget={widget} />, { settings: { hideErrors: true } });
  expect(container.querySelectorAll(".service-block")).toHaveLength(4);
  expect(container.querySelectorAll("[data-metric-history]")).toHaveLength(7);
  expect(JSON.parse(screen.getByTestId("observed").textContent)).toEqual(
    Object.fromEntries(fields.map((field) => [`hbm.${field}`, summary[field]])),
  );
  expect(useWidgetAPI).toHaveBeenCalledTimes(1);
  expect(useWidgetAPI.mock.calls[0][1]).toBe("summary");
});

it("avoids fabricated points for absent older API counters or malformed values, and preserves real zero", () => {
  useWidgetAPI.mockReturnValue({
    data: { passed: 0, failed: 2, warning: null, alarms: "0", queued: -1 },
    error: undefined,
  });
  const widget = { type: "hbm", extended: true, metricHistory: selection, fields };
  const { container } = renderWithProviders(<Example widget={widget} />, { settings: { hideErrors: true } });
  expect(container.querySelectorAll(".service-block")).toHaveLength(7);
  expect(JSON.parse(screen.getByTestId("observed").textContent)).toEqual({ "hbm.passed": 0, "hbm.failed": 2 });
  expect(container.querySelector('[data-metric-history="hbm.hosts"] circle')).toBeNull();
  expect(container.querySelector('[data-metric-history="hbm.passed"] circle')).not.toBeNull();
});

it("records observed changes only and inserts gaps when a selected HBM counter becomes unavailable", () => {
  const widget = { type: "hbm", extended: true, metricHistory: "hbm.queued" };
  useWidgetAPI.mockReturnValue({ data: summary, error: undefined });
  const { container, rerender } = renderWithProviders(<Example widget={widget} />, { settings: { hideErrors: true } });
  const chart = () => container.querySelector('[data-metric-history="hbm.queued"]');
  expect(chart().querySelectorAll("circle")).toHaveLength(1);
  useWidgetAPI.mockReturnValue({ data: { ...summary, queued: 2 }, error: undefined });
  rerender(<Example widget={widget} />);
  expect(chart().querySelectorAll("circle")).toHaveLength(2);
  useWidgetAPI.mockReturnValue({ data: { ...summary, queued: undefined }, error: undefined });
  rerender(<Example widget={widget} />);
  expect(JSON.parse(screen.getByTestId("observed").textContent)).toEqual({ "hbm.queued": null });
  useWidgetAPI.mockReturnValue({ data: { ...summary, queued: 1 }, error: undefined });
  rerender(<Example widget={widget} />);
  expect(chart().querySelectorAll("circle")).toHaveLength(3);
  expect(chart().querySelectorAll("path")[1].getAttribute("d").match(/M/g)).toHaveLength(2);
});
