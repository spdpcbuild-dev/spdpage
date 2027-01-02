// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import AzureDevOps from "widgets/azuredevops/component";
import GameDig from "widgets/gamedig/component";
import GitLab from "widgets/gitlab/component";
import Mastodon from "widgets/mastodon/component";
import Minecraft from "widgets/minecraft/component";

import { renderWithProviders } from "test-utils/render-with-providers";

import { MetricHistoryProvider, useMetricHistory } from "./metric-context";
import { metricFields, metricSeries } from "./metric-history";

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
  const widget = { type, ...options, metricHistory: Object.keys(metricFields[type]).join(",") };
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

const cases = [
  [
    "gamedig",
    GameDig,
    { status: { online: true, name: "Server", map: "Map", players: 0, maxplayers: 64, bots: 2, ping: 40 } },
    { fields: ["map"] },
    { players: 0, maxPlayers: 64, bots: 2, ping: 40 },
  ],
  [
    "minecraft",
    Minecraft,
    {
      status: {
        online: true,
        players: { online: 3, max: 20, sample: [{ name: "PRIVATE_PLAYER" }] },
        latency: 16,
        version: "1.20",
      },
    },
    {},
    { players: 3, latency: 16 },
  ],
  [
    "mastodon",
    Mastodon,
    {
      instance: {
        stats: { user_count: 8, status_count: 0, domain_count: 3 },
        contact_account: { username: "PRIVATE_USER" },
      },
    },
    {},
    { user_count: 8, status_count: 0, domain_count: 3 },
  ],
  [
    "gitlab",
    GitLab,
    { counts: { groups_count: 2, issues_count: 0, merge_requests_count: 4, projects_count: 9 } },
    {},
    { groups: 2, issues: 0, merges: 4, projects: 9 },
  ],
  [
    "azuredevops",
    AzureDevOps,
    {
      pr: {
        count: 3,
        value: [
          { createdBy: { uniqueName: "PRIVATE_EMAIL" }, reviewers: [{ vote: 5 }] },
          { createdBy: { uniqueName: "PRIVATE_EMAIL" }, reviewers: [{ vote: 0 }] },
          { createdBy: { uniqueName: "OTHER_PRIVATE_EMAIL" }, reviewers: [{ vote: 10 }] },
        ],
      },
      pipeline: { value: [{ result: "succeeded" }] },
    },
    { userEmail: "PRIVATE_EMAIL", repositoryId: "repo" },
    { totalPrs: 3, myPrs: 2, approved: 1 },
  ],
];
it.each(cases)(
  "%s observes only aggregate numeric fields from existing requests",
  (type, Component, fixtures, options, expected) => {
    inspect(type, Component, fixtures, options);
    expect(observed()).toEqual(
      Object.fromEntries(Object.entries(expected).map(([field, value]) => [`${type}.${field}`, [value]])),
    );
    expect(new Set(useWidgetAPI.mock.calls.map(([, endpoint]) => String(endpoint)))).toEqual(
      new Set(Object.keys(fixtures)),
    );
    expect(screen.getByTestId("observed").textContent).not.toContain("PRIVATE");
  },
);
it("GameDig records missing online/status observations as gaps rather than zero", () => {
  const fixtures = { status: { online: true, players: 5, maxplayers: 20, bots: 0, ping: 30 } };
  const { rerender } = inspect("gamedig", GameDig, fixtures);
  fixtures.status = { online: false };
  rerender();
  fixtures.status = { online: true, players: 0, maxplayers: 20, bots: 0, ping: 20 };
  rerender();
  expect(observed()["gamedig.players"]).toEqual([5, null, 0]);
  const chart = metricSeries(observed()["gamedig.players"].map((value, index) => ({ at: index, value })));
  expect(chart.path.match(/M/g)).toHaveLength(2);
  expect(chart.path).not.toContain("L");
});
it("Minecraft does not convert an offline or missing sample to a numeric zero", () => {
  const fixtures = { status: { online: true, players: { online: 2, max: 10 }, latency: 20 } };
  const { rerender } = inspect("minecraft", Minecraft, fixtures);
  fixtures.status = { online: false };
  rerender();
  fixtures.status = { online: true, players: { online: 0, max: 10 } };
  rerender();
  expect(observed()).toEqual({ "minecraft.players": [2, null, 0], "minecraft.latency": [20, null] });
});
it("Azure DevOps does not fabricate current-user counts from incomplete metadata or an empty build list", () => {
  inspect(
    "azuredevops",
    AzureDevOps,
    { pr: { count: 3, value: [{}] }, pipeline: { value: [] } },
    { userEmail: "PRIVATE", repositoryId: "repo" },
  );
  expect(observed()).toEqual({ "azuredevops.totalPrs": [3] });
});
it("Mastodon and GitLab missing counters are omitted instead of fabricated zeros", () => {
  inspect("mastodon", Mastodon, { instance: { stats: { status_count: 0 } } });
  expect(observed()).toEqual({ "mastodon.status_count": [0] });
});
