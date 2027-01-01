// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import Ghostfolio from "widgets/ghostfolio/component";
import LubeLogger from "widgets/lubelogger/component";
import SparkyFitness from "widgets/sparkyfitness/component";
import Tandoor from "widgets/tandoor/component";
import Wallos from "widgets/wallos/component";

import { renderWithProviders } from "test-utils/render-with-providers";

import { MetricHistoryProvider, useMetricHistory } from "./metric-context";
import { metricFields, metricPrivacyHint, metricRequiresOptIn, selectedMetrics, selectMetric } from "./metric-history";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
function Probe() {
  const { history } = useMetricHistory();
  return (
    <output data-testid="observed">
      {JSON.stringify(Object.fromEntries(Object.entries(history).map(([id, samples]) => [id, samples.at(-1)?.value])))}
    </output>
  );
}
function inspect(type, Component, fixtures, options = {}) {
  useWidgetAPI.mockReset();
  useWidgetAPI.mockImplementation((_widget, endpoint) => ({ data: fixtures[endpoint], error: undefined }));
  const widget = { type, metricHistory: Object.keys(metricFields[type]).join(","), ...options };
  renderWithProviders(
    <MetricHistoryProvider widget={widget}>
      <Component service={{ widget }} />
      <Probe />
    </MetricHistoryProvider>,
    { settings: { hideErrors: true } },
  );
  return JSON.parse(screen.getByTestId("observed").textContent);
}
const privateTypes = ["lubelogger", "wallos", "ghostfolio", "sparkyfitness"];
it("private charts are all unselected by default; only selected allowlisted IDs are observed", () => {
  for (const type of privateTypes) {
    const first = Object.keys(metricFields[type])[0];
    expect(metricRequiresOptIn(type)).toBe(true);
    expect(selectedMetrics(type)).toEqual([]);
    expect(selectedMetrics(type, "")).toEqual([]);
    expect(selectedMetrics(type, "none")).toEqual([]);
    expect(selectMetric(type, "", first, true)).toBe(first);
    expect(selectedMetrics(type, first)).toEqual([first]);
  }
  expect(selectedMetrics("tandoor")).toEqual(["tandoor.recipes", "tandoor.keywords"]);
  expect(metricFields.ghostfolio).not.toHaveProperty("ghostfolio.net_worth");
  expect(Object.keys(metricFields.wallos)).toEqual(["wallos.activeSubscriptions"]);
  expect(metricFields.firefly).toBeUndefined();
  expect(metricFields.ntfy).toBeUndefined();
});
it("private opt-in guidance exists in six languages", () => {
  const hints = ["en", "pl", "de", "es", "fr", "it"].map((lang) => metricPrivacyHint(lang));
  expect(new Set(hints).size).toBe(6);
  expect(hints.every((text) => text.length > 30)).toBe(true);
});
const vehicles = [
  {
    vehicleData: { id: 1, year: 2020, model: "Private model" },
    veryUrgentReminderCount: 1,
    urgentReminderCount: 2,
    notUrgentReminderCount: 3,
    serviceRecordCount: 5,
  },
  {
    vehicleData: { id: 2, year: 2021, model: "Other" },
    veryUrgentReminderCount: 0,
    urgentReminderCount: 0,
    notUrgentReminderCount: 0,
    serviceRecordCount: 1,
  },
];
it("LubeLogger charts actual aggregate counts, no vehicle model/date history", () => {
  expect(inspect("lubelogger", LubeLogger, { vehicleinfo: vehicles })).toEqual({
    "lubelogger.vehicles": 2,
    "lubelogger.serviceRecords": 6,
    "lubelogger.reminders": 6,
  });
  expect(useWidgetAPI).toHaveBeenCalledTimes(1);
  expect(useWidgetAPI.mock.calls[0][1]).toBe("vehicleinfo");
});
it("LubeLogger respects individual vehicle filter and does not invent a missing count", () => {
  const result = inspect(
    "lubelogger",
    LubeLogger,
    { vehicleinfo: [{ ...vehicles[0], urgentReminderCount: undefined }, vehicles[1]] },
    { vehicleID: 1 },
  );
  expect(result).toEqual({ "lubelogger.serviceRecords": 5 });
});
it("Tandoor uses existing aggregate recipe/keyword/user counts only", () => {
  expect(
    inspect("tandoor", Tandoor, {
      space: { results: [{ user_count: 2, recipe_count: 10, name: "Private household" }] },
      keyword: { count: 0, results: [] },
    }),
  ).toEqual({ "tandoor.users": 2, "tandoor.recipes": 10, "tandoor.keywords": 0 });
});
it("Wallos opt-in charts only active subscriptions count; no currency or additional endpoint", () => {
  const field = "wallos.activeSubscriptions";
  const result = inspect(
    "wallos",
    Wallos,
    { get_subscriptions: { subscriptions: [{ name: "Private service" }] } },
    { fields: ["activeSubscriptions"], metricHistory: field },
  );
  expect(result).toEqual({ "wallos.activeSubscriptions": 1 });
  expect(useWidgetAPI.mock.calls.map((call) => call[1]).filter(Boolean)).toEqual(
    expect.arrayContaining(["get_subscriptions"]),
  );
  expect(useWidgetAPI.mock.calls.every((call) => !call[1] || call[1] === "get_subscriptions")).toBe(true);
});
it("Wallos never records price or invents zero for missing subscription data", () => {
  expect(inspect("wallos", Wallos, { get_subscriptions: {} }, { fields: ["activeSubscriptions"] })).toEqual({});
});
it("Ghostfolio only records observed normalized percentage values on explicit selection", () => {
  const result = inspect("ghostfolio", Ghostfolio, {
    today: { performance: { netPerformancePercentageWithCurrencyEffect: 0.1, currentNetWorth: 12345 } },
    year: { performance: { grossPerformancePercentage: -0.05 } },
    max: { performance: { currentGrossPerformancePercent: 0 } },
  });
  expect(result).toEqual({
    "ghostfolio.gross_percent_today": 10,
    "ghostfolio.gross_percent_1y": -5,
    "ghostfolio.gross_percent_max": 0,
  });
  expect(useWidgetAPI.mock.calls.every((call) => !call[1] || ["today", "year", "max"].includes(call[1]))).toBe(true);
});
it("Ghostfolio does not observe private metrics merely because extended mode enabled", () => {
  expect(
    inspect(
      "ghostfolio",
      Ghostfolio,
      {
        today: { performance: { netPerformancePercentageWithCurrencyEffect: 0.1 } },
        year: { performance: { grossPerformancePercentage: 0.05 } },
        max: { performance: { currentGrossPerformancePercent: 0 } },
      },
      { extended: true, metricHistory: undefined },
    ),
  ).toEqual({});
});
it("SparkyFitness observes expressly chosen existing metrics only, including real negative remainder", () => {
  expect(
    inspect(
      "sparkyfitness",
      SparkyFitness,
      { stats: { eaten: 123, burned: 75, remaining: -5, steps: 0 } },
      { metricHistory: "sparkyfitness.remaining,sparkyfitness.steps" },
    ),
  ).toEqual({ "sparkyfitness.remaining": -5, "sparkyfitness.steps": 0 });
  expect(useWidgetAPI.mock.calls.every((call) => call[1] === "stats")).toBe(true);
});
it("SparkyFitness does not collect when extended enabled but no charts chosen", () => {
  expect(
    inspect(
      "sparkyfitness",
      SparkyFitness,
      { stats: { eaten: 123, burned: 75, remaining: 5, steps: 0 } },
      { extended: true, metricHistory: undefined },
    ),
  ).toEqual({});
});
