// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import Dispatcharr from "widgets/dispatcharr/component";
import Tracearr from "widgets/tracearr/component";
import Xteve from "widgets/xteve/component";
import YourSpotify from "widgets/yourspotify/component";

import { renderWithProviders } from "test-utils/render-with-providers";

import { MetricHistoryProvider, useMetricHistory } from "./metric-context";
import { metricFields, selectedMetrics } from "./metric-history";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

function Probe() {
  const { history } = useMetricHistory();
  return (
    <output data-testid="observed">
      {JSON.stringify(
        Object.fromEntries(Object.entries(history).map(([id, samples]) => [id, samples.map(({ value }) => value)])),
      )}
    </output>
  );
}
const observed = () => JSON.parse(screen.getByTestId("observed").textContent);
function inspect(type, Component, fixtures, options = {}) {
  useWidgetAPI.mockImplementation((_widget, endpoint) => ({ data: fixtures[endpoint], error: undefined }));
  const widget = { type, extended: true, metricHistory: Object.keys(metricFields[type]).join(","), ...options };
  const ui = () => (
    <MetricHistoryProvider widget={widget}>
      <Component service={{ widget }} />
      <Probe />
    </MetricHistoryProvider>
  );
  const rendered = renderWithProviders(ui(), { settings: { hideErrors: true } });
  return { rerender: () => rendered.rerender(ui()) };
}
afterEach(() => vi.clearAllMocks());

it("Dispatcharr charts only aggregate reported count and bitrate, including actual zero", () => {
  inspect("dispatcharr", Dispatcharr, {
    channels: { count: 21 },
    streams: {
      count: 2,
      channels: [
        { client_count: 0, avg_bitrate_kbps: 1500, clients: [], stream_name: "PRIVATE_NAME" },
        { clients: [{ ip: "PRIVATE_IP" }], avg_bitrate_kbps: 500 },
      ],
    },
  });
  expect(observed()).toEqual({
    "dispatcharr.channels": [21],
    "dispatcharr.streams": [2],
    "dispatcharr.clients": [1],
    "dispatcharr.aggregateBitrate": [2000000],
  });
  expect(new Set(useWidgetAPI.mock.calls.map(([, endpoint]) => endpoint))).toEqual(new Set(["channels", "streams"]));
  expect(screen.queryByText("PRIVATE_NAME")).toBeNull();
});
it("Dispatcharr does not substitute zero for incomplete channel status", () => {
  inspect("dispatcharr", Dispatcharr, { channels: { count: 0 }, streams: { count: 1, channels: [{ clients: [] }] } });
  expect(observed()).toEqual({ "dispatcharr.channels": [0], "dispatcharr.streams": [1], "dispatcharr.clients": [0] });
});
it("Tracearr now-playing extension defaults to summary and charts exact documented unit-bearing bitrate", () => {
  inspect("tracearr", Tracearr, {
    streams: { summary: { total: 2, transcodes: 1, directPlays: 1, totalBitrate: "2.5 Mbps" } },
  });
  expect(observed()).toEqual({
    "tracearr.streams": [2],
    "tracearr.transcodes": [1],
    "tracearr.directplay": [1],
    "tracearr.bitrate": [2500000],
  });
  expect(new Set(useWidgetAPI.mock.calls.map(([, endpoint]) => endpoint))).toEqual(new Set(["streams"]));
});
it("Tracearr explicitly chosen legacy details mode still records aggregate observations and gaps", () => {
  const fixtures = { streams: { data: [], summary: { total: 0, transcodes: 0, directPlays: 0, totalBitrate: "—" } } };
  const { rerender } = inspect("tracearr", Tracearr, fixtures, { view: "details" });
  expect(observed()).toEqual({ "tracearr.streams": [0], "tracearr.transcodes": [0], "tracearr.directplay": [0] });
  fixtures.streams = undefined;
  rerender();
  expect(observed()["tracearr.streams"]).toEqual([0, null]);
});
it("xTeVe records only reported status fields", () => {
  inspect("xteve", Xteve, {
    undefined: { "streams.all": 21, "streams.active": 2, "streams.xepg": 0, token: "PRIVATE_TOKEN" },
  });
  expect(observed()).toEqual({ "xteve.streams_all": [21], "xteve.streams_active": [2], "xteve.streams_xepg": [0] });
});
it("YourSpotify does not record private listening totals unless the owner explicitly chooses metrics", () => {
  const fixtures = { songs: 10, time: 1000, artists: 2 };
  expect(selectedMetrics("yourspotify")).toEqual([]);
  inspect("yourspotify", YourSpotify, fixtures, { metricHistory: undefined });
  expect(observed()).toEqual({});
});
it("YourSpotify opted-in aggregate charts convert documented milliseconds to seconds", () => {
  inspect("yourspotify", YourSpotify, { songs: 10, time: 2500, artists: 2 });
  expect(observed()).toEqual({ "yourspotify.songs": [10], "yourspotify.time": [2.5], "yourspotify.artists": [2] });
  expect(new Set(useWidgetAPI.mock.calls.map(([, endpoint]) => endpoint))).toEqual(
    new Set(["songs", "time", "artists"]),
  );
});
