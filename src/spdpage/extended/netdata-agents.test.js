import { beforeEach, expect, it, vi } from "vitest";

import { agentLabels, parseNetdataAgents } from "./netdata-agents";
import { forgetNetdata, netdataHosts, netdataSeries, normalizeHosts } from "./netdata-reader";

import { mark, ReaderError } from "spdpage/gaming/reader";

const { askLocal } = vi.hoisted(() => ({ askLocal: vi.fn() }));
vi.mock("spdpage/gaming/local", async (load) => ({ ...(await load()), askLocal }));
const response = (value) => ({ status: 200, body: Buffer.from(JSON.stringify(value)), headers: {} });
const missing = { status: 404, body: Buffer.from("not found"), headers: {} };
const primary = "http://192.168.10.2:19999";
const pc = "http://192.168.10.3:19999";
const laptop = "https://100.64.10.4:19999";
const widget = { url: primary, username: "admin", password: "secret", netdataAgents: `PC = ${pc}\nLAPTOP = ${laptop}` };
const ids = [`@agent:${mark(pc)}`, `@agent:${mark(laptop)}`];

beforeEach(() => {
  forgetNetdata();
  askLocal.mockReset();
});
it("validates explicit LAN/VPN inputs; rejects credentials, SSRF targets, duplicate endpoints and paths", () => {
  expect(parseNetdataAgents(widget.netdataAgents)).toEqual({
    valid: true,
    agents: [
      { name: "PC", url: pc },
      { name: "LAPTOP", url: laptop },
    ],
  });
  for (const address of [
    "http://127.0.0.1:19999",
    "http://169.254.169.254:19999",
    "http://8.8.8.8:19999",
    "http://[::1]:19999",
    "http://evil.local:19999",
    "http://192.168.10.3:19999/api",
    "http://192.168.10.3:19999?x=1",
    "http://u:p@192.168.10.3:19999",
    "http://192.168.10.3:0",
    "http://192.168.10.3:99999",
    "file:///etc/passwd",
    "http://192.168.10.3:19999#secret",
    "http://192.168.10.3:19999@evil.local",
  ])
    expect(parseNetdataAgents(`bad = ${address}`).valid, address).toBe(false);
  expect(parseNetdataAgents(`PC = ${pc}\ncopy = ${pc}/`).valid).toBe(false);
  expect(
    parseNetdataAgents(Array.from({ length: 9 }, (_, i) => `pc${i}=http://10.0.0.${i + 1}:19999`).join("\n")).valid,
  ).toBe(false);
  expect(new Set(["en", "pl", "de", "es", "fr", "it"].map((lang) => agentLabels(lang)[0])).size).toBe(6);
});
it("lists offline name-only rows once without losing status", () => {
  const info = {
    uid: "local-guid",
    mirrored_hosts_status: [
      { hostname: "parent", guid: "local-guid", hops: 0, reachable: true },
      { hostname: "PC", reachable: false },
    ],
  };
  const modern = { agents: [{ nm: "parent", mg: "local-guid" }], nodes: [{ nm: "PC", state: "offline", hops: 1 }] };
  expect(normalizeHosts(info, modern)).toEqual([
    { id: "@local", name: "parent", state: "online" },
    { id: "PC", name: "PC", state: "offline" },
  ]);
});
it("keeps explicitly configured Windows laptop offline, queries Windows PC through its own address without primary credentials", async () => {
  askLocal.mockImplementation(async (url) => {
    if (url.startsWith(laptop)) throw new ReaderError("down");
    if (url === primary + "/api/v1/info") return response({ uid: "nasty", hostname: "NASTY" });
    if (url === pc + "/api/v1/info") return response({ uid: "pc-guid", hostname: "Windows PC" });
    if (url === pc + "/api/v1/charts") return response({ charts: { "system.cpu": { title: "CPU", units: "%" } } });
    if (url.startsWith(pc + "/api/v1/data?")) return response({ labels: ["time", "busy"], data: [[1, 30]] });
    return missing;
  });
  const result = await netdataHosts(widget);
  expect(result).toEqual([
    { id: "@local", name: "NASTY", state: "online" },
    { id: ids[0], name: "PC", state: "online" },
    { id: ids[1], name: "LAPTOP", state: "offline" },
  ]);
  expect((await netdataSeries(widget, ids[0], "system.cpu", false, 900)).points).toEqual([[1, 30]]);
  expect(
    askLocal.mock.calls
      .filter(([url]) => url.startsWith(pc) || url.startsWith(laptop))
      .every(([, opts]) => opts.headers.Authorization === undefined),
  ).toBe(true);
  expect(
    askLocal.mock.calls.some(
      ([url, opts]) => url.startsWith(primary) && opts.headers.Authorization.startsWith("Basic "),
    ),
  ).toBe(true);
  const known = askLocal.mock.calls.length;
  await expect(netdataSeries(widget, "@agent:not-configured", "system.cpu", false, 900)).rejects.toThrow("denied");
  await expect(
    netdataSeries({ ...widget, netdataAgents: "Bad = http://169.254.169.254:19999" }, ids[0], "system.cpu", false, 900),
  ).rejects.toThrow("denied");
  expect(askLocal.mock.calls.length).toBe(known);
  expect(JSON.stringify(result)).not.toContain(pc);
});
