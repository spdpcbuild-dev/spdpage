// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import Argo from "widgets/argocd/component";
import Syncthing from "widgets/syncthing/component";
import Watchtower from "widgets/watchtower/component";
import Zabbix from "widgets/zabbix/component";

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
function inspect(type, Component, fixtures, fields) {
  useWidgetAPI.mockImplementation((_widget, endpoint) => ({ data: fixtures[endpoint], error: undefined }));
  const widget = { type, fields, metricHistory: Object.keys(metricFields[type]).join(",") };
  renderWithProviders(
    <MetricHistoryProvider widget={widget}>
      <Component service={{ widget }} />
      <Probe />
    </MetricHistoryProvider>,
    { settings: { hideErrors: true } },
  );
  return JSON.parse(screen.getByTestId("observed").textContent);
}

it("records independent Argo health and sync counts, even when not shown on the compact tile", () => {
  const saved = inspect(
    "argocd",
    Argo,
    {
      applications: {
        items: [
          { status: { sync: { status: "Synced" }, health: { status: "Healthy" } } },
          { status: { sync: { status: "OutOfSync" }, health: { status: "Degraded" } } },
        ],
      },
    },
    ["apps"],
  );
  expect(saved).toMatchObject({
    "argocd.apps": 2,
    "argocd.synced": 1,
    "argocd.outOfSync": 1,
    "argocd.degraded": 1,
    "argocd.missing": 0,
  });
  expect(screen.queryByText("argocd.degraded")).toBeNull();
});

it("does not imply an Argo health count from malformed or absent status", () => {
  const saved = inspect("argocd", Argo, { applications: { items: [{ status: { sync: { status: "Synced" } } }] } });
  expect(saved).toMatchObject({ "argocd.apps": 1, "argocd.synced": 1 });
  expect(Object.hasOwn(saved, "argocd.healthy")).toBe(false);
});

it("records real peer count, completion percentage and bytes, not a missing error count", () => {
  const saved = inspect("syncthing", Syncthing, {
    connections: { connections: { peer: { connected: true }, other: { connected: false } } },
    completion: { completion: 75.5, globalBytes: 1234567 },
    error: {},
  });
  expect(saved).toEqual({ "syncthing.connected": 1, "syncthing.synced": 75.5, "syncthing.storage": 1234567 });
});

it("parses only valid numeric Watchtower exporter gauges, including real zero", () => {
  const saved = inspect("watchtower", Watchtower, {
    watchtower: {
      watchtower_containers_scanned: "8",
      watchtower_containers_updated: "0",
      watchtower_containers_failed: "NaN",
    },
  });
  expect(saved).toEqual({ "watchtower.containers_scanned": 8, "watchtower.containers_updated": 0 });
});

it("records severity count from actual Zabbix trigger data and ignores malformed priorities", () => {
  const saved = inspect("zabbix", Zabbix, { trigger: [{ priority: "2" }, { priority: "5" }, { priority: "2" }] });
  expect(saved).toMatchObject({ "zabbix.warning": 2, "zabbix.disaster": 1, "zabbix.unclassified": 0 });
});

it("does not report zero for missing priority in a Zabbix trigger", () => {
  const saved = inspect("zabbix", Zabbix, { trigger: [{ priority: "2" }, {}] });
  expect(saved).toEqual({});
});
