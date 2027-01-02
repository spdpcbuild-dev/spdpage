import { beforeEach, expect, it, vi } from "vitest";
import { handler } from "../../pages/api/spdpage/netdata";

const { lookup, hosts, catalog, series, summary } = vi.hoisted(() => ({
  lookup: vi.fn(),
  hosts: vi.fn(),
  catalog: vi.fn(),
  series: vi.fn(),
  summary: vi.fn(),
}));
vi.mock("utils/config/service-helpers", () => ({ default: lookup }));
vi.mock("utils/auth", () => ({ withAuth: (handler) => handler }));
vi.mock("spdpage/extended/netdata-reader", () => ({
  netdataHosts: hosts,
  netdataCatalog: catalog,
  netdataSeries: series,
  netdataSummary: summary,
}));

const oldWidget = {
  type: "netdata",
  url: "http://192.168.10.1:19999",
  netdataAgents: "Other = http://192.168.10.2:19999",
  netdataHosts: '["other"]',
};

function reply() {
  const res = { status: vi.fn(), json: vi.fn(), end: vi.fn(), setHeader: vi.fn() };
  res.status.mockReturnValue(res);
  return res;
}
const req = (mode, extra = {}) => ({ method: "GET", query: { group: "Main", service: "Netdata", mode, ...extra } });
beforeEach(() => {
  vi.clearAllMocks();
  lookup.mockResolvedValue(oldWidget);
});
it("never discovers additional agents through the legacy host endpoint", async () => {
  hosts.mockResolvedValue([
    { id: "@local", name: "Local" },
    { id: "child", name: "Child" },
  ]);
  const res = reply();
  await handler(req("hosts"), res);
  expect(hosts).toHaveBeenCalledWith({ ...oldWidget, netdataAgents: undefined, netdataHosts: undefined });
  expect(res.json).toHaveBeenCalledWith([{ id: "@local", name: "Local" }]);
});
it("rejects child and independent-agent routes; still returns local catalog and metrics", async () => {
  for (const host of ["child", "@agent:key"]) {
    for (const mode of ["catalog", "series"]) {
      const res = reply();
      await handler(req(mode, { host, chart: "system.cpu" }), res);
      expect(res.status).toHaveBeenCalledWith(400);
    }
  }
  expect(catalog).not.toHaveBeenCalled();
  expect(series).not.toHaveBeenCalled();
  const res = reply();
  const chart = { id: "system.cpu" };
  catalog.mockResolvedValue([chart]);
  await handler(req("catalog", { host: "@local" }), res);
  expect(catalog).toHaveBeenCalledWith(oldWidget, "@local");
  expect(res.json).toHaveBeenCalledWith([chart]);
  const payload = { points: [[123, 10]], dimensions: ["user"] };
  series.mockResolvedValue(payload);
  await handler(req("series", { host: "@local", chart: "system.cpu", history: "true", period: "240" }), res);
  expect(series).toHaveBeenCalledWith(oldWidget, "@local", "system.cpu", true, "240");
  expect(res.json).toHaveBeenCalledWith(payload);
});
