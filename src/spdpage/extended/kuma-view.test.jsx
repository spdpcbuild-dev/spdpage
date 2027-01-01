// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { KumaResults } from "./kuma-view";

const text = Object.assign((key) => key, { language: "en" });
const data = {
  groups: [
    {
      id: 1,
      name: "LAN",
      monitors: [
        {
          id: 11,
          name: "NAS",
          status: "up",
          history: [
            { status: "up", ping: 4 },
            { status: "pending", ping: null },
            { status: "down", ping: 0 },
          ],
          currentPing: 0,
          averagePing: 2,
          uptime: 90,
          certificateDays: 3,
          certificateValid: true,
          tags: [{ name: "zone", value: "home" }],
          url: "https://nas.test/",
        },
      ],
    },
  ],
  incidents: [{ id: 1, title: "Incident test", content: "Investigating" }],
  maintenance: [{ id: 1, title: "Maintenance test", description: "Testing", slots: [], dateRange: [] }],
};
describe("Uptime Kuma extended layout", () => {
  it("shows actual history and chart as independent controls", () => {
    const { container } = render(<KumaResults data={data} text={text} widget={{ kumaChart: true }} />);
    expect(screen.getByText("LAN")).toBeTruthy();
    expect(screen.getByText("kuma_up")).toBeTruthy();
    expect(screen.getAllByText("0 ms").length).toBeGreaterThan(0);
    expect(screen.getByText("2 ms")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("img", { name: "kumaChart" })).toBeTruthy();
    expect(container.querySelectorAll("svg line")).toHaveLength(0);
    expect(screen.getByText("Incident test")).toBeTruthy();
    expect(screen.getByText("Maintenance test")).toBeTruthy();
    expect(screen.getByRole("link", { name: "NAS" }).getAttribute("href")).toBe("https://nas.test/");
    expect(screen.getByText("zone: home")).toBeTruthy();
  });

  it("switches all independently and does not hide chart when squares are off", () => {
    render(
      <KumaResults
        data={data}
        text={text}
        widget={{
          kumaShowGroups: false,
          kumaStatus: false,
          kumaUptime: false,
          kumaCurrentPing: false,
          kumaAveragePing: false,
          kumaHistory: false,
          kumaChart: true,
          kumaIncidents: false,
          kumaMaintenance: false,
          kumaCertificate: false,
          kumaTags: false,
          kumaUrl: false,
        }}
      />,
    );
    expect(screen.queryByText("LAN")).toBeNull();
    expect(screen.queryByText("kuma_up")).toBeNull();
    expect(screen.queryByText("kumaUptime")).toBeNull();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.getByRole("img", { name: "kumaChart" })).toBeTruthy();
    expect(screen.queryByText("Incident test")).toBeNull();
    expect(screen.queryByText("Maintenance test")).toBeNull();
    expect(screen.queryByText("zone: home")).toBeNull();
    expect(screen.queryByRole("link", { name: "NAS" })).toBeNull();
  });
});

it("limits latency chart to the global time window without changing the configured event list", () => {
  const now = Date.parse("2027-01-02T00:00:00Z");
  const dated = structuredClone(data);
  dated.groups[0].monitors[0].history = [
    { time: "2027-01-01T22:00:00Z", ping: 400, status: "up" },
    { time: "2027-01-01T23:59:30Z", ping: 7, status: "up" },
  ];
  render(
    <KumaResults data={dated} text={text} widget={{ kumaChart: true }} policy={{ mode: "live", seconds: 60, now }} />,
  );
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(screen.getByText("kumaChart · 7 ms")).toBeTruthy();
});
