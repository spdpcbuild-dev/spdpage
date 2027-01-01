// @vitest-environment jsdom
import { screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import Autobrr from "widgets/autobrr/component";
import DevelancacheUI from "widgets/develancacheui/component";
import DownloadStation from "widgets/downloadstation/component";
import ESPHome from "widgets/esphome/component";
import FileFlows from "widgets/fileflows/component";
import Medusa from "widgets/medusa/component";
import Mylar from "widgets/mylar/component";
import Octoprint from "widgets/octoprint/component";
import Readarr from "widgets/readarr/component";
import Slskd from "widgets/slskd/component";
import Sportarr from "widgets/sportarr/component";
import Unmanic from "widgets/unmanic/component";

import { renderWithProviders } from "test-utils/render-with-providers";

import { MetricHistoryProvider, useMetricHistory } from "./metric-context";
import { metricFields } from "./metric-history";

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

function observed() {
  return JSON.parse(screen.getByTestId("observed").textContent);
}

function inspect(type, Component, fixtures, options = {}) {
  useWidgetAPI.mockImplementation((_widget, endpoint) => ({ data: fixtures[endpoint], error: undefined }));
  const widget = { type, ...options, metricHistory: Object.keys(metricFields[type]).join(",") };
  renderWithProviders(
    <MetricHistoryProvider widget={widget}>
      <Component service={{ widget }} />
      <Probe />
    </MetricHistoryProvider>,
    { settings: { hideErrors: true } },
  );
}

const completeTask = {
  size: 1024,
  additional: { transfer: { size_downloaded: 1024, speed_download: 0, speed_upload: 128 } },
};
const incompleteTask = {
  size: 2048,
  additional: { transfer: { size_downloaded: 100, speed_download: 256, speed_upload: 0 } },
};

const cases = [
  [
    "autobrr",
    Autobrr,
    {
      stats: { push_approved_count: 7, push_rejected_count: 0 },
      filters: [{ id: 1 }],
      indexers: [{ id: 1 }, { id: 2 }],
    },
    {},
    { approvedPushes: 7, rejectedPushes: 0, filters: 1, indexers: 2 },
  ],
  [
    "develancacheui",
    DevelancacheUI,
    {
      stats: { totalCacheHitBytes: 1024, totalCacheMissBytes: 0 },
    },
    {},
    { cachehitbytes: 1024, cachemissbytes: 0 },
  ],
  [
    "downloadstation",
    DownloadStation,
    { list: { data: { tasks: [completeTask, incompleteTask] } } },
    {},
    { leech: 1, seed: 1, download: 256, upload: 128 },
  ],
  [
    "fileflows",
    FileFlows,
    { status_v2: { Unprocessed: 4, Processing: 1, Processed: 30, Failed: 0 } },
    { version: 2 },
    { queue: 4, processing: 1, processed: 30, failed: 0 },
  ],
  [
    "medusa",
    Medusa,
    {
      stats: { data: { ep_snatched: 3, shows_active: 10 } },
      future: { data: { later: [{}], missed: [{}, {}], soon: [], today: [{}] } },
    },
    {},
    { wanted: 4, queued: 3, series: 10 },
  ],
  [
    "mylar",
    Mylar,
    {
      series: { data: [{}] },
      issues: { data: [{ totalIssues: 10 }, { totalIssues: 3 }] },
      wanted: { issues: [{}, {}] },
    },
    {},
    { series: 1, issues: 13, wanted: 2 },
  ],
  [
    "readarr",
    Readarr,
    { book: { have: 2 }, "wanted/missing": { totalRecords: 3 }, "queue/status": { totalCount: 0 } },
    {},
    { books: 2, wanted: 3, queued: 0 },
  ],
  [
    "slskd",
    Slskd,
    { application: { shares: { files: 100 } }, downloads: [{}, {}], uploads: [] },
    { fields: ["slskStatus"] },
    { downloads: 2, uploads: 0, sharedFiles: 100 },
  ],
  [
    "sportarr",
    Sportarr,
    { "wanted/missing": { totalRecords: 5 }, queue: { total: 0 }, leagues: { total: 7 } },
    {},
    { wanted: 5, queued: 0, leagues: 7 },
  ],
  [
    "esphome",
    ESPHome,
    { undefined: { one: true, two: false, three: null } },
    { fields: ["total"] },
    { online: 1, offline: 1, offline_alt: 2, unknown: 1, total: 3 },
  ],
  [
    "octoprint",
    Octoprint,
    {
      printer_stats: { state: { text: "Printing" }, temperature: { tool0: { actual: 200 }, bed: { actual: 60 } } },
      job_stats: { progress: { completion: 0 } },
    },
    {},
    { temp_tool: 200, temp_bed: 60, job_completion: 0 },
  ],
];

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it.each(cases)(
  "%s observes only its audited numeric fields from existing endpoints",
  (type, Component, fixtures, options, expected) => {
    inspect(type, Component, fixtures, options);
    expect(observed()).toEqual(
      Object.fromEntries(Object.entries(expected).map(([field, value]) => [`${type}.${field}`, value])),
    );
    const requested = new Set(useWidgetAPI.mock.calls.map(([, endpoint]) => String(endpoint)));
    expect(requested).toEqual(new Set(Object.keys(fixtures)));
  },
);

it("does not mistake Download Station missing transfer fields for observed zeros", () => {
  inspect("downloadstation", DownloadStation, { list: { data: { tasks: [{ size: 1024 }] } } });
  expect(observed()).toEqual({});
});

it("observes an actual empty Download Station task list as zeros", () => {
  inspect("downloadstation", DownloadStation, { list: { data: { tasks: [] } } });
  expect(observed()).toEqual({
    "downloadstation.download": 0,
    "downloadstation.upload": 0,
    "downloadstation.leech": 0,
    "downloadstation.seed": 0,
  });
});

it("FileFlows v1 has no invented failed count, and ignores a formatted time", () => {
  inspect("fileflows", FileFlows, { status: { queue: 0, processing: 2, processed: 3, time: "1:23" } });
  expect(observed()).toEqual({ "fileflows.queue": 0, "fileflows.processing": 2, "fileflows.processed": 3 });
});

it("slskd does not chart fallback zero when shares or transfers were malformed", () => {
  inspect("slskd", Slskd, { application: {}, downloads: { length: 1 }, uploads: [] });
  expect(observed()).toEqual({ "slskd.uploads": 0 });
});

it("ESPHome rejects non-status content instead of treating it as an offline device", () => {
  inspect("esphome", ESPHome, { undefined: { one: true, two: "false" } });
  expect(observed()).toEqual({});
});

it("Unmanic charts already requested worker and pending totals without an extra pending POST", async () => {
  const fetch = vi.fn(async () => ({ json: async () => ({ recordsTotal: 7 }) }));
  vi.stubGlobal("fetch", fetch);
  inspect("unmanic", Unmanic, { workers: { active_workers: 0, total_workers: 2 } });
  await waitFor(() => {
    expect(observed()).toEqual({
      "unmanic.active_workers": 0,
      "unmanic.total_workers": 2,
      "unmanic.records_total": 7,
    });
  });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0][1]).toEqual({ method: "POST" });
});
