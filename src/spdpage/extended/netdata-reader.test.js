import { beforeEach, expect, it, vi } from "vitest";
import {
  compactTraffic,
  compactValue,
  forgetNetdata,
  netdataCatalog,
  netdataHosts,
  netdataSeries,
  normalizeCatalog,
  normalizeData,
  normalizeHosts,
} from "./netdata-reader";
const { askLocal } = vi.hoisted(() => ({ askLocal: vi.fn() }));
vi.mock("spdpage/gaming/local", async (load) => ({ ...(await load()), askLocal }));
const info = {
  uid: "local-guid",
  mirrored_hosts_status: [
    { guid: "local-guid", hostname: "parent", hops: 0, reachable: true },
    { guid: "child-guid", hostname: "child", hops: 1, reachable: false },
  ],
};
const catalog = {
  charts: {
    "system.cpu": { title: "CPU", context: "system.cpu", units: "%", dimensions: { user: {}, system: {}, idle: {} } },
    "disk.io.sda": { title: "I/O", units: "KiB/s", dimensions: { reads: {}, writes: {} } },
  },
};
const response = (value) => ({ status: 200, body: Buffer.from(JSON.stringify(value)), headers: {} });
const widget = { url: "https://netdata.local", username: "reader", password: "secret" };
beforeEach(() => {
  forgetNetdata();
  askLocal.mockReset();
});
it("discovers all reachable and disconnected hosts with actual status", () => {
  expect(normalizeHosts(info)).toEqual([
    { id: "@local", name: "parent", state: "online" },
    { id: "child-guid", name: "child", state: "offline" },
  ]);
  expect(normalizeHosts({ hostname: "standalone" })).toEqual([{ id: "@local", name: "standalone", state: "online" }]);
  expect(normalizeHosts({ mirrored_hosts: ["parent", "unknown"] })[1]).toEqual({
    id: "unknown",
    name: "unknown",
    state: "unknown",
  });
});
it("catalog preserves every chart and dimensions", () => {
  expect(normalizeCatalog(catalog).map((c) => c.id)).toEqual(["system.cpu", "disk.io.sda"]);
  expect(
    normalizeCatalog({
      charts: Object.fromEntries(Array.from({ length: 2200 }, (_, i) => [`custom.${i}`, { title: `custom ${i}` }])),
    }),
  ).toHaveLength(2200);
});
it("uses configured origin only, discovered host and catalog, actual history timestamps and gaps", async () => {
  askLocal.mockImplementation(async (url) => {
    if (url.endsWith("/api/v1/info")) return response(info);
    if (/\/api\/v[23]\/nodes$/.test(url)) return missing;
    if (url.endsWith("/api/v1/charts")) return response(catalog);
    return response({
      labels: ["time", "reads", "writes"],
      data: [
        [120, 2, null],
        [100, 1, -1],
      ],
    });
  });
  expect(await netdataHosts(widget)).toHaveLength(2);
  expect(await netdataCatalog(widget, "child-guid")).toHaveLength(2);
  const series = await netdataSeries(widget, "child-guid", "disk.io.sda", true, 3600);
  expect(series.points).toEqual([
    [100, 1, -1],
    [120, 2, null],
  ]);
  expect(askLocal).toHaveBeenLastCalledWith(
    expect.stringContaining("https://netdata.local/host/child-guid/api/v1/data?after=-3600"),
    { headers: { Accept: "application/json", Authorization: "Basic cmVhZGVyOnNlY3JldA==" } },
  );
  const calls = askLocal.mock.calls.length;
  await expect(netdataSeries(widget, "child-guid", "../../configuration", true, 3600)).rejects.toThrow("missing");
  await expect(netdataCatalog(widget, "evil.example/")).rejects.toThrow("denied");
  expect(askLocal.mock.calls.length).toBe(calls);
});
it("accepts v3 context metadata and wrapped historical data for modern fallback", async () => {
  askLocal.mockImplementation(async (url) => {
    if (url.endsWith("/api/v1/info")) return response(info);
    if (/\/api\/v[23]\/nodes$/.test(url)) return missing;
    if (url.endsWith("/api/v1/charts")) return { status: 404, body: Buffer.from("not found"), headers: {} };
    if (url.includes("/api/v3/contexts?"))
      return response({ contexts: { "system.cpu": { title: "CPU", units: "%" } } });
    return response({ result: { labels: ["time", "user"], data: [[1, 10]] } });
  });
  expect((await netdataSeries(widget, "@local", "system.cpu", true, 900)).points).toEqual([[1, 10]]);
  const localQuery = new URL(askLocal.mock.calls.at(-1)[0]);
  expect(localQuery.pathname).toBe("/api/v3/data");
  expect(localQuery.searchParams.get("scope_nodes")).toBe("local-guid");
  expect(localQuery.searchParams.get("group_by")).toBe("instance,dimension");
  await netdataSeries(widget, "child-guid", "system.cpu", true, 900);
  const remoteQuery = new URL(askLocal.mock.calls.at(-1)[0]);
  expect(remoteQuery.searchParams.get("scope_nodes")).toBe("child-guid");
  expect(remoteQuery.searchParams.get("nodes")).toBe("child-guid");
  expect(remoteQuery.searchParams.get("scope_contexts")).toBe("system.cpu");
});
it("computes local CPU and RAM only from actual readings", () => {
  expect(
    compactValue(normalizeData({ labels: ["time", "user", "system", "idle"], data: [[2, 30, 10, 60]] }, {}), "cpu"),
  ).toBe(40);
  expect(
    compactValue(normalizeData({ labels: ["time", "used", "free", "cached"], data: [[2, 50, 25, 25]] }, {}), "ram"),
  ).toBe(50);
  expect(
    compactValue(normalizeData({ labels: ["time", "used", "free"], data: [[2, 50, null]] }, {}), "ram"),
  ).toBeNull();
});

const modernNodes = {
  api: 2,
  agents: [{ mg: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", nm: "NASTY", ai: 0 }],
  nodes: [
    { mg: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", nm: "NASTY", hops: 0, state: "reachable", ni: 0, st: { ai: 0 } },
    {
      mg: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
      nd: "11111111-1111-1111-1111-111111111111",
      nm: "PI-NODE",
      hops: 1,
      state: "reachable",
      ni: 1,
      st: { ai: 0 },
    },
    { mg: "cccccccc-cccc-cccc-cccc-cccccccccccc", nm: "PC", hops: 1, state: "reachable", ni: 2, st: { ai: 0 } },
    { mg: "dddddddd-dddd-dddd-dddd-dddddddddddd", nm: "LAPTOP", hops: 1, state: "stale", ni: 3, st: { ai: 0 } },
  ],
};
const parentInfo = { uid: modernNodes.agents[0].mg, mirrored_hosts: ["NASTY", "PI-NODE"] };
const missing = { status: 404, body: Buffer.from("not found"), headers: {} };

it("merges modern node inventory without duplicating legacy names and preserves saved hostname/cloud-id selections", async () => {
  askLocal.mockImplementation(async (url) => {
    if (url.endsWith("/api/v1/info")) return response(parentInfo);
    if (url.endsWith("/api/v3/nodes")) return response(modernNodes);
    if (url.endsWith("/api/v1/charts")) return response(catalog);
    return missing;
  });
  const selected = { ...widget, netdataHosts: JSON.stringify(["@local", "PI-NODE", modernNodes.nodes[2].mg]) };
  expect(await netdataHosts(selected)).toEqual([
    { id: "@local", name: "NASTY", state: "online" },
    { id: "PI-NODE", name: "PI-NODE", state: "online" },
    { id: modernNodes.nodes[2].mg, name: "PC", state: "online" },
    { id: modernNodes.nodes[3].mg, name: "LAPTOP", state: "offline" },
  ]);
  await netdataCatalog(selected, "PI-NODE");
  expect(askLocal.mock.calls.at(-1)[0]).toBe(`https://netdata.local/host/${modernNodes.nodes[1].mg}/api/v1/charts`);
  expect((await netdataHosts({ ...widget, netdataHosts: JSON.stringify([modernNodes.nodes[1].nd]) }))[1].id).toBe(
    modernNodes.nodes[1].nd,
  );
});

it("uses v2 nodes when v3 unsupported and exact scoped v2 queries when v1 charts unavailable", async () => {
  askLocal.mockImplementation(async (url) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname === "/api/v1/info") return missing;
    if (pathname === "/api/v2/nodes") return response(modernNodes);
    if (pathname === "/api/v2/contexts" && searchParams.get("scope_nodes") === modernNodes.nodes[2].mg)
      return response({ contexts: { "system.cpu": { title: "CPU", units: "%" } } });
    if (pathname === "/api/v2/data" && searchParams.get("nodes") === modernNodes.nodes[2].mg)
      return response({ result: { labels: ["time", "busy"], data: [[2, 42]] } });
    return missing;
  });
  expect((await netdataHosts(widget)).map((h) => h.name)).toEqual(["NASTY", "PI-NODE", "PC", "LAPTOP"]);
  expect((await netdataSeries(widget, modernNodes.nodes[2].mg, "system.cpu", false, 900)).points).toEqual([[2, 42]]);
  expect(new URL(askLocal.mock.calls.at(-1)[0]).searchParams.get("scope_nodes")).toBe(modernNodes.nodes[2].mg);
  const calls = askLocal.mock.calls.length;
  await expect(netdataCatalog(widget, "other.unauthorized")).rejects.toThrow("denied");
  expect(askLocal.mock.calls.length).toBe(calls);
});

it("does not collapse equal hostnames of different machine GUIDs or accept ambiguous aliases", async () => {
  const ambiguous = {
    ...modernNodes,
    nodes: [...modernNodes.nodes, { ...modernNodes.nodes[2], mg: "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee" }],
  };
  expect(normalizeHosts(parentInfo, ambiguous).filter((h) => h.name === "PC")).toHaveLength(2);
  askLocal.mockImplementation(async (url) =>
    url.endsWith("/api/v1/info") ? response(parentInfo) : response(ambiguous),
  );
  await expect(netdataCatalog(widget, "PC")).rejects.toThrow("denied");
});

it("extracts real aggregate RX/TX, preserving zero and unknown independently", () => {
  expect(compactTraffic({ units: "kilobits/s", dimensions: ["received", "sent"], points: [[1, 0, -2500]] })).toEqual({
    rx: 0,
    tx: 2500000,
  });
  expect(
    compactTraffic({ units: "kilobits/s", dimensions: ["eth0|received", "eth0|sent"], points: [[1, 1000, null]] }),
  ).toEqual({ rx: 1000000, tx: null });
  expect(compactTraffic({ units: "bytes", dimensions: ["received", "sent"], points: [[1, 0, -1]] })).toEqual({
    rx: null,
    tx: null,
  });
});
