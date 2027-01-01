import { beforeEach, describe, expect, it, vi } from "vitest";

import { json } from "./ask";
import { networkAdminReaders as readers } from "./network-admin-reader";

vi.mock("./ask", () => ({ json: vi.fn() }));
const config = { url: "http://local.example", key: "secret", password: "pass", org: "org" };
beforeEach(() => {
  json.mockReset();
});
const mock = (responses) =>
  json.mockImplementation(async (_, path) => {
    if (!Object.hasOwn(responses, path)) throw Error("unexpected");
    return responses[path];
  });
describe("network administration readers", () => {
  it("uses only Authentik counts and selected outpost fields", async () => {
    mock({
      "/api/v3/core/applications/?page_size=1": { pagination: { count: 2 } },
      "/api/v3/core/groups/?page_size=1": { pagination: { count: 3 } },
      "/api/v3/outposts/instances/?page_size=1": { pagination: { count: 1 } },
      "/api/v3/outposts/instances/?page_size=5": {
        results: [{ name: "private", type: "proxy", providers: ["secret"], config: { secret: "private" } }],
      },
    });
    const data = await readers.authentik.read(config);
    expect(data.sections.networkIdentityCounts.map((r) => r.value)).toEqual([2, 3, 1]);
    expect(data.sections.networkOutposts[0]).toMatchObject({ name: null, value: 1, textValue: "PROXY" });
    expect(JSON.stringify(data)).not.toContain("private");
  });
  it("preserves both NetAlertX API versions and zero counts", async () => {
    mock({
      "/devices/totals": [12, 8, 2, 0, 3, 1],
      "/php/server/devices.php?action=getDevicesTotals": ["12", "8", "2", "0", "3", "1"],
    });
    const modern = await readers.netalertx.read({
      ...config,
      version: 2,
      networkDiscoveryDown: false,
      networkDiscoveryNew: false,
    });
    const old = await readers.netalertx.read({ ...config, networkDiscoveryDown: false, networkDiscoveryNew: false });
    expect(old).toEqual(modern);
    expect(old.sections.networkDiscoveryCounts.map((r) => r.value)).toEqual([12, 8, 2, 0, 3, 1]);
  });
  it("shows anonymous NetAlertX status results only on REST API", async () => {
    mock({
      "/devices/by-status?status=down": [{ id: "private", title: "private", favorite: 1 }],
      "/devices/by-status?status=new": [],
    });
    const result = await readers.netalertx.read({ ...config, version: 2, networkDiscoveryCounts: false });
    expect(result.sections.networkDiscoveryDown[0]).toMatchObject({ name: null, valueKey: "networkFavorite" });
    expect(JSON.stringify(result)).not.toContain("private");
  });
  it("uses bounded Pangolin pages, excludes target addresses and unknown health", async () => {
    mock({
      "/v1/org/org/sites?pageSize=1": {
        data: { sites: [{ name: "private", online: true, megabytesIn: 1, megabytesOut: 2, address: "private" }] },
      },
      "/v1/org/org/resources?pageSize=1": {
        data: { resources: [{ name: "private", enabled: true, targets: [{ address: "private" }] }] },
      },
    });
    const data = await readers.pangolin.read({ ...config, networkRowCount: 1 });
    expect(data.sections.networkPangolinSites[0]).toMatchObject({ value: 3000000, name: null });
    expect(data.sections.networkPangolinResources[0]).toMatchObject({ value: 1, valueKey: null });
    expect(JSON.stringify(data)).not.toContain("private");
  });
  it("WireGuard peers redact names and key material; missing byte counters are omitted", async () => {
    mock({
      "/api/client": [
        {
          name: "private",
          privateKey: "private",
          enabled: true,
          latestHandshakeAt: null,
          transferRx: 0,
          transferTx: 4,
        },
        { enabled: false, latestHandshakeAt: null },
      ],
    });
    const data = await readers.wgeasy.read({ ...config, version: 2, username: "user" });
    expect(data.sections.networkWgSummary.map((r) => r.key)).not.toContain("networkTransferRx");
    expect(data.sections.networkWgPeers[0]).toMatchObject({ name: null, value: 4, valueKey: null });
    expect(JSON.stringify(data)).not.toContain("private");
    expect(json.mock.calls[0][2].headers.Authorization).toBe("Basic dXNlcjpwYXNz");
  });
  it("UniFi requires API key, exact site and does not expose IDs", async () => {
    const id = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    mock({
      "/proxy/network/integration/v1/sites?limit=100": { data: [{ id, internalReference: "default" }] },
      [`/proxy/network/integration/v1/sites/${id}/devices?limit=5`]: {
        totalCount: 12,
        data: [{ name: "private", model: "U6", state: "ONLINE", ipAddress: "private" }],
      },
      [`/proxy/network/integration/v1/sites/${id}/clients?limit=1`]: { totalCount: 20, data: [{ name: "private" }] },
    });
    const data = await readers.unifi.read(config);
    expect(data.sections.networkUnifiCounts.map((r) => r.value)).toEqual([12, 20]);
    expect(data.sections.networkUnifiDevices[0]).toMatchObject({ name: null, online: true, textValue: "U6" });
    expect(JSON.stringify(data)).not.toContain(id);
    expect(JSON.stringify(data)).not.toContain("private");
    json.mockClear();
    expect((await readers.unifi.read({ ...config, key: "" })).sections.networkUnifiCounts).toBeNull();
    expect(json).not.toHaveBeenCalled();
  });
});
