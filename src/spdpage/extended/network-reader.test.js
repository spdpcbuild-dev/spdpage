import { describe, expect, it, vi } from "vitest";
import { json } from "./ask";
import { networkReaders } from "./network-reader";
import { entityIds, networkCount } from "./network-settings";

vi.mock("./ask", () => ({ json: vi.fn() }));

describe("extended network widgets", () => {
  it("only returns public Gitea repositories and whitelisted fields", async () => {
    json.mockImplementation(async (_, path) =>
      path.endsWith("/version")
        ? { version: "1.25" }
        : {
            data: [
              { id: 1, full_name: "owner/public", private: false, open_issues_count: 2, secret: "secret" },
              { id: 2, full_name: "owner/private", private: true },
            ],
          },
    );
    const data = await networkReaders.gitea.read({ type: "gitea", key: "token" });
    expect(data.repos).toHaveLength(1);
    expect(JSON.stringify(data)).not.toMatch(/owner\/private|secret|token/);
    expect(json.mock.calls.at(-1)[2].headers.Authorization).toBe("Bearer token");
  });
  it("does not export Caddy addresses or raw config", async () => {
    json.mockResolvedValue([{ address: "private.internal:123", num_requests: 0, fails: 3 }]);
    expect(await networkReaders.caddy.read({ type: "caddy" })).toEqual({
      upstreams: [{ id: 0, requests: 0, fails: 3 }],
    });
    expect(json.mock.calls.at(-1)[1]).toBe("/reverse_proxy/upstreams");
  });
  it("reveals only valid host-port addresses when explicitly enabled", async () => {
    json.mockResolvedValue([
      { address: "router.example:123", num_requests: 1, fails: 0 },
      { address: "http://user:password@router.example", num_requests: 0, fails: 0 },
      { address: "unix//private/socket", num_requests: 0, fails: 0 },
    ]);
    const result = await networkReaders.caddy.read({ type: "caddy", networkUpstreamAddresses: true });
    expect(result.upstreams[0].address).toBe("router.example:123");
    expect(JSON.stringify(result)).not.toMatch(/password|private\/socket/);
  });
  it("includes private repository names only under explicit opt-in", async () => {
    json.mockImplementation(async (_, path) =>
      path.endsWith("/version")
        ? { version: "1.25" }
        : { data: [{ id: 2, full_name: "owner/private", private: true, description: "hidden" }] },
    );
    const data = await networkReaders.gitea.read({ type: "gitea", networkPrivateRepos: true });
    expect(data.repos[0].name).toBe("owner/private");
    expect(JSON.stringify(data)).not.toContain("hidden");
    expect(json.mock.calls.at(-1)[1]).toContain("private=true");
  });
  it("anonymizes DNS client identifiers and aggregates stats", async () => {
    json.mockResolvedValue({
      top_clients: [{ "192.168.1.1": 80 }],
      dns_queries: [0, 20],
      blocked_filtering: [0, 5],
      num_dns_queries: 20,
    });
    const data = await networkReaders.adguard.read({
      type: "adguard",
      networkFiltering: false,
      username: "u",
      password: "p",
    });
    expect(data.clients).toEqual([80]);
    expect(data.queries).toEqual({ total: 20, perPeriod: [0, 20], blocked: [0, 5] });
    expect(data.filtering).toBeUndefined();
    expect(JSON.stringify(data)).not.toContain("192.168");
  });
  it("reads only selected HA sensor/device states and bounds entity IDs", async () => {
    json.mockClear().mockResolvedValue({
      state: "0",
      attributes: { friendly_name: "Temperature", unit_of_measurement: "°C", token: "hidden" },
    });
    const widget = {
      type: "homeassistant",
      key: "abc",
      networkEntityIds: "sensor.temp,person.owner,sensor.temp,../../config,light.test",
      networkRowCount: 1,
    };
    expect(entityIds(widget)).toEqual(["sensor.temp"]);
    expect(networkCount({ networkRowCount: 100 })).toBe(20);
    const data = await networkReaders.homeassistant.read(widget);
    expect(data.entities).toEqual([{ id: "sensor.temp", name: "Temperature", state: "0", unit: "°C" }]);
    expect(json).toHaveBeenCalledTimes(1);
    expect(json.mock.calls[0][1]).toEqual("/api/states/sensor.temp");
  });
  it("handles RouterOS string values and partial endpoint failure", async () => {
    json.mockImplementation(async (_, path) => {
      if (path.includes("resource")) throw new Error("denied");
      return [{ name: "eth0", running: "true", disabled: "false", "rx-byte": "0", "tx-byte": "120", mac: "hidden" }];
    });
    const data = await networkReaders.mikrotik.read({ type: "mikrotik" });
    expect(data.resources).toBeNull();
    expect(data.interfaces).toEqual([{ name: "eth0", running: true, disabled: false, rx: 0, tx: 120, type: null }]);
  });
});
