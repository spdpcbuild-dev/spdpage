// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import DiskStation from "widgets/diskstation/component";
import OpenMediaVault from "widgets/openmediavault/component";
import Qnap from "widgets/qnap/component";
import TrueNas from "widgets/truenas/component";
import UniFiDrive from "widgets/unifi_drive/component";

import { renderWithProviders } from "test-utils/render-with-providers";

import truenas from "widgets/truenas/widget";
import { MetricHistoryProvider, useMetricHistory } from "./metric-context";
import { metricFields, metricOptions, selectedMetrics } from "./metric-history";
import { TrueNasDetails } from "./server-view";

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

it("records DiskStation actual zero RAM, seconds, selected volume and CPU, not localized display strings", () => {
  const results = inspect(
    "diskstation",
    DiskStation,
    {
      system_info: { data: { up_time: "48:02:01" } },
      system_storage: {
        data: {
          vol_info: [
            { name: "volume_1", used_size: "20", total_size: "100" },
            { name: "volume_2", used_size: "50", total_size: "100" },
          ],
        },
      },
      utilization: { data: { cpu: { user_load: "20", system_load: "5" }, memory: { real_usage: 0 } } },
    },
    { volume: "volume_2" },
  );
  expect(results).toEqual({
    "diskstation.volumeAvailable": 50,
    "diskstation.uptime": 172921,
    "resources.cpu": 25,
    "resources.mem": 0,
  });
});
it("does not record absent DiskStation selected volume or malformed values", () => {
  const results = inspect(
    "diskstation",
    DiskStation,
    {
      system_info: { data: { up_time: "48:00:00" } },
      system_storage: { data: { vol_info: [{ name: "volume_1", used_size: "20", total_size: "100" }] } },
      utilization: { data: { cpu: { user_load: "oops", system_load: "5" }, memory: { real_usage: "25" } } },
    },
    { volume: "missing" },
  );
  expect(results).toEqual({ "diskstation.uptime": 172800, "resources.mem": 25 });
});
it("records QNAP observed CPU, RAM, temperature and pool usage", () => {
  const result = inspect("qnap", Qnap, {
    status: {
      system: {
        cpu_usage: { _cdata: "12 %" },
        total_memory: { _cdata: "100" },
        free_memory: { _cdata: "75" },
        sys_tempc: { _text: "35" },
      },
      volume: {
        volumeUseList: { volumeUse: [{ total_size: { _cdata: "100" }, free_size: { _cdata: "80" } }] },
        volumeList: { volume: [{ volumeLabel: { _cdata: "A" } }] },
      },
    },
  });
  expect(result).toMatchObject({
    "qnap.cpuUsage": 12,
    "qnap.memUsage": 25,
    "qnap.systemTempC": 35,
    "qnap.poolUsage": expect.closeTo(20),
  });
  expect(result).not.toHaveProperty("qnap.volumeUsage");
});
it("records TrueNAS system info and current alert count", () => {
  const result = inspect("truenas", TrueNas, {
    alerts: { pending: 0 },
    status: { loadavg: [0.5], uptime_seconds: 50 },
  });
  expect(result).toEqual({ "truenas.load": 0.5, "truenas.alerts": 0, "truenas.uptime": 50 });
});
it("limits OpenMediaVault chart choices and defaults to the current read-only method", () => {
  expect(metricOptions("openmediavault", "smart.getListBg")).toEqual([
    "openmediavault.passed",
    "openmediavault.failed",
  ]);
  expect(selectedMetrics("openmediavault", undefined, "downloader.getDownloadList")).toEqual([
    "openmediavault.total",
    "openmediavault.downloading",
  ]);
  const result = inspect(
    "openmediavault",
    OpenMediaVault,
    {
      undefined: {
        response: {
          output: JSON.stringify({
            data: [
              { monitor: true, overallstatus: "GOOD" },
              { monitor: true, overallstatus: "BAD" },
            ],
          }),
        },
      },
    },
    { method: "smart.getListBg" },
  );
  expect(result).toEqual({ "openmediavault.passed": 1, "openmediavault.failed": 1 });
});
it("records UniFi Drive capacity only from complete actual pool values", () => {
  const result = inspect("unifi_drive", UniFiDrive, {
    storage: {
      pools: [
        { capacity: 100, usage: 25 },
        { capacity: 200, usage: 50 },
      ],
    },
  });
  expect(result).toEqual({ "unifi_drive.used": 75, "unifi_drive.available": 225, "unifi_drive.total": 300 });
});
it("omits UniFi capacity charts when any value is unavailable", () => {
  const result = inspect("unifi_drive", UniFiDrive, {
    storage: { pools: [{ capacity: 100, usage: 25 }, { capacity: 200 }] },
  });
  expect(result).toEqual({});
});
it("sanitizes TrueNAS disk.query results, preserving only documented safe metadata", () => {
  const fixture = [
    { name: "sda", size: 500, model: "Drive", type: "SSD", serial: "SECRET", identifier: "secret", passwd: "P" },
  ];
  expect(truenas.mappings.disks.wsMethod).toBe("disk.query");
  expect(truenas.mappings.disks.map(fixture)).toEqual([{ name: "sda", model: "Drive", type: "SSD", size: 500 }]);
  expect(truenas.mappings.disks.map(Buffer.from(JSON.stringify(fixture)))).toEqual([
    { name: "sda", model: "Drive", type: "SSD", size: 500 },
  ]);
});
it("lists only selected TrueNAS disks with shared native rows and no legacy RPC", () => {
  useWidgetAPI.mockReturnValue({
    data: [
      { name: "sda", size: 500, model: "Drive A", type: "SSD" },
      { name: "sdb", size: 300, model: "Drive B", type: "HDD" },
    ],
  });
  renderWithProviders(<TrueNasDetails widget={{ type: "truenas", version: 2, serverSelection: "sdb" }} />);
  expect(screen.getByText("sdb")).toBeTruthy();
  expect(screen.queryByText("sda")).toBeNull();
});
it("does not issue unverified legacy TrueNAS requests", () => {
  useWidgetAPI.mockReset();
  useWidgetAPI.mockReturnValue({});
  renderWithProviders(<TrueNasDetails widget={{ type: "truenas", version: 1 }} />);
  expect(useWidgetAPI).toHaveBeenCalledWith(expect.objectContaining({ version: 1 }), "");
  expect(screen.getByText(/require TrueNAS widget version 2/)).toBeTruthy();
});

it("does not produce OpenMediaVault chart counts when RPC rows lack the status flag", () => {
  const result = inspect(
    "openmediavault",
    OpenMediaVault,
    { undefined: { response: { data: [{ running: true }, {}] } } },
    { method: "services.getStatus" },
  );
  expect(result).toEqual({});
});
