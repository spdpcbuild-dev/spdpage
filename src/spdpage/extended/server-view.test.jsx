// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { LanguageContext } from "../text";

import { chooseRows, serverChange, serverSelection } from "./server-fields";
import { BeszelDetails, CheckmkDetails, NetmapDetails, ScrutinyDetails } from "./server-view";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

it("filters by multiple identifiers, keeps zero readings and saves an empty choice explicitly", () => {
  expect(chooseRows([{ id: 1 }, { id: 2, name: "test" }, { id: 3 }], "1,TEST", 1)).toEqual([{ id: 1 }]);
  expect(serverChange("netmap", "status", "status", false)).toEqual("none");
  expect(serverSelection("netmap", "none")).toEqual([]);
});

it("renders NetMap real response fields while omitting unavailable history", () => {
  useWidgetAPI.mockReturnValue({
    data: [
      { device_id: 1, display_name: "Router", status: "online", avg_rtt_24h: 0, uptime_24h: 1, rtt_sparkline: [null] },
    ],
  });
  render(
    <LanguageContext.Provider value="pl">
      <NetmapDetails widget={{ type: "netmap", serverDetails: "latency,history" }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Router")).toBeInTheDocument();
  expect(screen.getByText(/Opóźnienie.*0 ms/)).toBeInTheDocument();
  expect(screen.queryByText(/Ostatnie pomiary/)).toBeNull();
});

it("does not turn a missing Beszel value into a zero reading", () => {
  useWidgetAPI.mockReturnValue({ data: { items: [{ id: "1", name: "Node", status: "up", info: { cpu: 0 } }] } });
  render(<BeszelDetails widget={{ type: "beszel", serverDetails: "cpu,memory", serverLimit: 1 }} />);
  expect(screen.getByText("Node")).toBeInTheDocument();
  expect(screen.getByText(/CPU:/)).toBeInTheDocument();
  expect(screen.queryByText(/Memory:/)).toBeNull();
});

it("does not request unselected Checkmk lists", () => {
  useWidgetAPI.mockImplementation((widget, endpoint) =>
    endpoint === "host_details" ? { data: { value: [{ id: "node", extensions: { name: "node", state: 0 } }] } } : {},
  );
  render(<CheckmkDetails widget={{ type: "checkmk", serverDetails: "hosts,status" }} />);
  expect(screen.getByText("node")).toBeInTheDocument();
  expect(screen.getByText("Online")).toBeInTheDocument();
  expect(useWidgetAPI.mock.calls.at(-1)[1]).toBe("");
});

it("shows Scrutiny device state and excludes archived disks and missing SMART values", () => {
  useWidgetAPI.mockReturnValue({
    data: {
      data: {
        summary: {
          a: { device: { device_name: "sda", device_status: 1 } },
          b: { device: { device_name: "sdb", archived: true } },
        },
      },
    },
  });
  render(<ScrutinyDetails widget={{ type: "scrutiny", serverDetails: "status,temp,hours" }} />);
  expect(screen.getByText("sda")).toBeInTheDocument();
  expect(screen.getByText("SMART failure")).toBeInTheDocument();
  expect(screen.queryByText("sdb")).toBeNull();
  expect(screen.queryByText(/Temperature:/)).toBeNull();
});
