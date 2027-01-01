import { beforeEach, describe, expect, it, vi } from "vitest";

import { json } from "./ask";
import { clearNetworkExtraSessions, networkExtraReaders } from "./network-extra-reader";

import { ReaderError } from "spdpage/gaming/reader";

vi.mock("./ask", () => ({ json: vi.fn() }));

beforeEach(() => {
  clearNetworkExtraSessions();
  json.mockReset();
});

const widget = { url: "http://example.test", key: "secret", username: "user", password: "pass" };
const mock = (responses) =>
  json.mockImplementation(async (_, path) => {
    if (!Object.hasOwn(responses, path)) throw new Error("unexpected path");
    return responses[path];
  });

describe("network extra readers", () => {
  it("uses Pi-hole 6 SID once, preserves real zeroes, bounds DNS types and history", async () => {
    mock({
      "/api/auth": { session: { valid: true, sid: "authSecret", validity: 60 } },
      "/api/stats/summary": {
        queries: {
          total: 32,
          blocked: 0,
          cached: 10,
          forwarded: 22,
          frequency: 0,
          types: { A: 20, AAAA: 12, "secretDomain.example": 99 },
        },
        clients: { active: 2 },
      },
      "/api/history": {
        history: [
          { timestamp: 1700000000, total: 0, blocked: 0 },
          { timestamp: 1700000100, total: 10, blocked: 1 },
        ],
      },
    });
    const data = await networkExtraReaders.pihole.read({ ...widget, version: 6, networkRowCount: 1 });
    expect(data.sections.networkDnsSummary.find(({ key }) => key === "networkBlocked").value).toBe(0);
    expect(data.sections.networkDnsTypes).toEqual([{ id: "A", name: "A", value: 20 }]);
    expect(data.sections.networkDnsHistory).toHaveLength(1);
    expect(json.mock.calls.filter(([, path]) => path === "/api/auth")).toHaveLength(1);
    expect(json.mock.calls.at(-1)[2].headers).toEqual({ "X-FTL-SID": "authSecret" });
    expect(JSON.stringify(data)).not.toMatch(/authSecret|secretDomain/);
  });
  it("re-authenticates Pi-hole rejected session and never returns token", async () => {
    let count = 0;
    json.mockImplementation(async (_, path, options) => {
      if (path === "/api/auth") return { session: { valid: true, sid: `sid${++count}`, validity: 60 } };
      if (options.headers["X-FTL-SID"] === "sid1") throw new ReaderError("key");
      return { queries: { total: 0 } };
    });
    const result = await networkExtraReaders.pihole.read({ ...widget, version: 6, networkDnsHistory: false });
    expect(count).toBe(2);
    expect(result.sections.networkDnsSummary[0].value).toBe(0);
    expect(JSON.stringify(result)).not.toContain("sid2");
  });
  it("supports Pi-hole 5 summary without inventing version-6 series", async () => {
    mock({
      "/admin/api.php?summaryRaw&auth=secret": { dns_queries_today: 5, ads_blocked_today: 1, queries_cached: 0 },
    });
    const data = await networkExtraReaders.pihole.read({ ...widget, version: 5 });
    expect(data.sections.networkDnsSummary).toHaveLength(3);
    expect(data.sections.networkDnsHistory).toBeUndefined();
    expect(data.sections.networkDnsTypes).toBeUndefined();
    expect(json.mock.calls).toHaveLength(1);
  });
  it("reads selected Technitium range and aligns timestamps without exposing client stats", async () => {
    mock({
      "/api/dashboard/stats/get?token=secret&utc=true&type=LastDay&node=cluster": {
        status: "ok",
        response: {
          stats: { totalQueries: 8, totalBlocked: 0 },
          topClients: [{ name: "sensitive" }],
          mainChartData: {
            labels: ["2027-01-01T10:00:00Z", "2027-01-01T11:00:00Z"],
            datasets: [
              { label: "Total", data: [0, 8] },
              { label: "Blocked", data: [0, 0] },
            ],
          },
        },
      },
    });
    const data = await networkExtraReaders.technitium.read({
      ...widget,
      range: "LastDay",
      node: "cluster",
      networkRowCount: 2,
    });
    expect(data.sections.networkDnsHistory.map(({ value, other }) => [value, other])).toEqual([
      [0, 0],
      [8, 0],
    ]);
    expect(JSON.stringify(data)).not.toContain("sensitive");
  });
  it("Traefik reports configured protocol totals and whitelisted state, not topology or rules", async () => {
    mock({
      "/api/overview": { http: { routers: { total: 2 }, services: { total: 1 } }, udp: { services: { total: 0 } } },
      "/api/http/routers": [
        { name: "private-name", rule: "Host(secret.example)", provider: "docker", status: "enabled", tls: {} },
      ],
      "/api/http/services": [
        { name: "service-name", status: "disabled", loadBalancer: { servers: [{ url: "http://private.example" }] } },
      ],
    });
    const data = await networkExtraReaders.traefik.read(widget);
    expect(data.sections.networkProxyOverview.map(({ value }) => value)).toEqual([2, 1, 0]);
    expect(data.sections.networkProxyHosts[0]).toMatchObject({ name: null, status: "enabled", tls: true });
    expect(JSON.stringify(data)).not.toMatch(/private-name|secret\.example|private\.example/);
  });
  it("NPM authenticates and omits raw config, DNS tokens, addresses and unknown expiry", async () => {
    mock({
      "/api/tokens": { token: "jwt-secret", expires: "2099-01-01T00:00:00Z" },
      "/api/nginx/proxy-hosts": [
        {
          enabled: false,
          domain_names: ["secret.example"],
          certificate_id: 0,
          forward_host: "private.example",
          meta: { nginx_online: false },
          advanced_config: "raw secret",
        },
      ],
      "/api/nginx/certificates": [
        {
          domain_names: ["private.example"],
          expires_on: "2027-01-03T00:00:00Z",
          meta: { dns_provider_credentials: "secret" },
        },
      ],
    });
    const data = await networkExtraReaders.npm.read(widget);
    expect(data.sections.networkProxyHosts[0]).toMatchObject({
      name: null,
      online: false,
      status: "disabled",
      tls: false,
    });
    expect(data.sections.networkCertificates[0]).toMatchObject({ name: null, expires: "2027-01-03T00:00:00Z" });
    expect(json.mock.calls.filter(([, path]) => path === "/api/tokens")).toHaveLength(1);
    expect(JSON.stringify(data)).not.toMatch(/jwt-secret|private\.example|raw secret|secret\.example/);
  });
  it("NetBird uses Token auth, excludes identity and IPs, enables names only by owner opt-in", async () => {
    mock({
      "/api/peers": [
        {
          name: "my-device",
          connected: true,
          login_expired: false,
          ip: "192.168.10.2",
          user_id: "SECRET_ID",
          os: "Linux",
          version: "0.14.0",
          last_seen: "2027-01-01T00:00:00Z",
        },
      ],
    });
    let data = await networkExtraReaders.netbird.read(widget);
    expect(data.sections.networkDeviceList[0].name).toBeNull();
    expect(json.mock.calls[0][2].headers.Authorization).toBe("Token secret");
    data = await networkExtraReaders.netbird.read({ ...widget, networkNames: true });
    expect(data.sections.networkDeviceList[0].name).toBe("my-device");
    expect(JSON.stringify(data)).not.toMatch(/192\.168|SECRET_ID/);
  });
  it("Headscale counts approved routes but does not publish keys or subnet routes", async () => {
    mock({
      "/api/v1/node": {
        nodes: [
          {
            givenName: "node",
            online: false,
            machineKey: "secret-key",
            approvedRoutes: ["192.168.0.0/16"],
            lastSeen: "2027-01-01T00:00:00Z",
            expiry: "0001-01-01T00:00:00Z",
          },
        ],
      },
    });
    const data = await networkExtraReaders.headscale.read(widget);
    expect(data.sections.networkDeviceList[0]).toMatchObject({ name: null, online: false, value: 1, expires: null });
    expect(JSON.stringify(data)).not.toMatch(/secret-key|192\.168/);
  });
  it("does not query any disabled section and never reports an unsupported API as zero", async () => {
    const data = await networkExtraReaders.headscale.read({
      ...widget,
      networkDeviceSummary: false,
      networkDeviceList: false,
    });
    expect(json).not.toHaveBeenCalled();
    expect(data.sections.networkDeviceSummary).toBeUndefined();
    json.mockRejectedValue(new Error("unsupported"));
    expect((await networkExtraReaders.headscale.read(widget)).sections.networkDeviceSummary).toBeNull();
  });
});
