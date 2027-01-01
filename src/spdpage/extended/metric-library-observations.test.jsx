// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import Atsumeru from "widgets/atsumeru/component";
import Booklore from "widgets/booklore/component";
import BookOrbit from "widgets/bookorbit/component";
import CalibreWeb from "widgets/calibreweb/component";
import ChannelsDVR from "widgets/channelsdvrserver/component";
import HDHomeRun from "widgets/hdhomerun/component";
import Karakeep from "widgets/karakeep/component";
import Linkwarden from "widgets/linkwarden/component";
import Mailcow from "widgets/mailcow/component";
import Ombi from "widgets/ombi/component";
import Sabnzbd from "widgets/sabnzbd/component";
import Suwayomi from "widgets/suwayomi/component";
import Trilium from "widgets/trilium/component";
import TubeArchivist from "widgets/tubearchivist/component";
import Vikunja from "widgets/vikunja/component";

import { renderWithProviders } from "test-utils/render-with-providers";

import { MetricHistoryProvider, useMetricHistory } from "./metric-context";
import { metricFields } from "./metric-history";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
vi.mock("utils/hooks/use-current-time", () => ({ default: () => Date.parse("2027-01-01T10:00:00Z") }));

function Probe() {
  const { history } = useMetricHistory();
  return (
    <output data-testid="observed">
      {JSON.stringify(Object.fromEntries(Object.entries(history).map(([id, samples]) => [id, samples.at(-1)?.value])))}
    </output>
  );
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
  return JSON.parse(screen.getByTestId("observed").textContent);
}

const cases = [
  [
    "sabnzbd",
    Sabnzbd,
    { queue: { queue: { speed: "1.5 M", noofslots: 0, timeleft: "00:00:00" } } },
    {},
    { rate: 1.5 * 1024 ** 2, queue: 0 },
  ],
  [
    "atsumeru",
    Atsumeru,
    { info: { stats: { total_series: 3, total_archives: 4, total_chapters: 5, total_categories: 0 } } },
    {},
    { series: 3, archives: 4, chapters: 5, categories: 0 },
  ],
  [
    "booklore",
    Booklore,
    { undefined: { libraries: 1, books: 100, reading: 4, finished: 6 } },
    {},
    { libraries: 1, books: 100 },
  ],
  [
    "bookorbit",
    BookOrbit,
    { undefined: { books: 100, authors: 50, series: 10, storage: 2048, reading: 2, finished: 3 } },
    { fields: ["books"] },
    { books: 100, authors: 50, series: 10, storage: 2048 },
  ],
  [
    "calibreweb",
    CalibreWeb,
    { stats: { books: 4, authors: 3, categories: 2, series: 1 } },
    {},
    { books: 4, authors: 3, categories: 2, series: 1 },
  ],
  [
    "channelsdvrserver",
    ChannelsDVR,
    { status: { stats: { groups: 2, files: 1, jobs: 5, rules: 0 } } },
    {},
    { shows: 2, recordings: 1, scheduled: 5, passes: 0 },
  ],
  [
    "ombi",
    Ombi,
    { "Request/count": { pending: 0, approved: 1, available: 2 } },
    {},
    { pending: 0, approved: 1, available: 2 },
  ],
  [
    "suwayomi",
    Suwayomi,
    {
      undefined: [
        { label: "suwayomi.download", count: 10 },
        { label: "suwayomi.nondownload", count: 4 },
        { label: "suwayomi.read", count: 2 },
        { label: "suwayomi.downloadedread", count: 1 },
      ],
    },
    {},
    { download: 10, nondownload: 4 },
  ],
  [
    "tubearchivist",
    TubeArchivist,
    { downloads: { pending: 0 }, videos: { doc_count: 7 }, channels: { doc_count: 2 }, playlists: { doc_count: 1 } },
    {},
    { downloads: 0, videos: 7, channels: 2, playlists: 1 },
  ],
  [
    "karakeep",
    Karakeep,
    { stats: { numBookmarks: 20, numFavorites: 3, numArchived: 4, numHighlights: 5, numLists: 2, numTags: 0 } },
    {},
    { bookmarks: 20, favorites: 3, archived: 4, highlights: 5, lists: 2, tags: 0 },
  ],
  [
    "linkwarden",
    Linkwarden,
    { collections: { response: [{ _count: { links: 2 } }, { _count: { links: 0 } }] }, tags: { response: [] } },
    {},
    { links: 2, collections: 2, tags: 0 },
  ],
  [
    "mailcow",
    Mailcow,
    { domains: [{ domain_name: "example.invalid", mboxes_in_domain: "3", msgs_total: "10", bytes_total: "1024" }] },
    {},
    { domains: 1, mailboxes: 3, mails: 10, storage: 1024 },
  ],
  [
    "trilium",
    Trilium,
    { metrics: { version: { app: "1.2.3" }, database: { activeNotes: 2 }, statistics: { databaseSizeBytes: 512 } } },
    {},
    { notesCount: 2, dbSize: 512 },
  ],
  [
    "vikunja",
    Vikunja,
    {
      projects: [{ id: 1 }, { id: -1 }],
      tasks: [
        { title: "Not a chart value", dueDateIsDefault: false, dueDate: "2027-01-02T00:00:00Z", inProgress: true },
        { dueDateIsDefault: false, dueDate: "2026-12-31T00:00:00Z", inProgress: false },
        { dueDateIsDefault: true, inProgress: false },
      ],
    },
    {},
    { projects: 1, tasks7d: 2, tasksOverdue: 1, tasksInProgress: 1 },
  ],
  [
    "hdhomerun",
    HDHomeRun,
    {
      lineup: [{ HD: 1 }, { HD: 0 }],
      status: [
        {
          SignalStrengthPercent: 70,
          SignalQualityPercent: 80,
          SymbolQualityPercent: 90,
          VctName: "Example",
          TargetIP: "192.0.2.1",
        },
      ],
    },
    { fields: ["channels"] },
    { channels: 2, hd: 1, signalStrength: 70, signalQuality: 80, symbolQuality: 90 },
  ],
];

afterEach(() => vi.clearAllMocks());

it.each(cases)(
  "%s observes only whitelisted aggregate readings through existing widget endpoints",
  (type, Component, fixtures, options, expected) => {
    expect(inspect(type, Component, fixtures, options)).toEqual(
      Object.fromEntries(Object.entries(expected).map(([field, value]) => [`${type}.${field}`, value])),
    );
    expect(new Set(useWidgetAPI.mock.calls.map(([, endpoint]) => String(endpoint)))).toEqual(
      new Set(Object.keys(fixtures)),
    );
  },
);

it("SABnzbd does not chart a partial or localized speed string or a formatted ETA", () => {
  expect(
    inspect("sabnzbd", Sabnzbd, { queue: { queue: { speed: "1,5 M", noofslots: 0, timeleft: "01:00:00" } } }),
  ).toEqual({ "sabnzbd.queue": 0 });
});

it("Mailcow only accepts exact unsigned decimal provider counters", () => {
  expect(
    inspect("mailcow", Mailcow, {
      domains: [{ mboxes_in_domain: "2junk", msgs_total: "0", bytes_total: "9007199254740993" }],
    }),
  ).toEqual({
    "mailcow.domains": 1,
    "mailcow.mails": 0,
  });
});

it("Linkwarden does not report a missing nested link count as zero", () => {
  expect(inspect("linkwarden", Linkwarden, { collections: [{}, { _count: { links: 2 } }], tags: [] })).toEqual({
    "linkwarden.collections": 2,
    "linkwarden.tags": 0,
  });
});

it("Trilium does not chart absent compact fallback values", () => {
  expect(inspect("trilium", Trilium, { metrics: { database: { activeNotes: 0 } } })).toEqual({
    "trilium.notesCount": 0,
  });
});

it("Vikunja does not infer unavailable due-date or progress counts", () => {
  expect(
    inspect("vikunja", Vikunja, { projects: [{ id: 1 }], tasks: [{ dueDateIsDefault: false, dueDate: "invalid" }] }),
  ).toEqual({
    "vikunja.projects": 1,
  });
});

it("Suwayomi uses only download readings already returned and never requests hidden counters", () => {
  expect(
    inspect("suwayomi", Suwayomi, { undefined: [{ label: "suwayomi.download", count: 0 }] }, { fields: ["download"] }),
  ).toEqual({
    "suwayomi.download": 0,
  });
  expect(new Set(useWidgetAPI.mock.calls.map(([, endpoint]) => String(endpoint)))).toEqual(new Set(["undefined"]));
});
