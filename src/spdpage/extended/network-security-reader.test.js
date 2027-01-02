import { beforeEach, describe, expect, it, vi } from "vitest";

import { json } from "./ask";
import { clearNetworkExtraSessions } from "./network-extra-reader";
import { networkSecurityReaders } from "./network-security-reader";

import { ReaderError } from "spdpage/gaming/reader";

vi.mock("./ask", () => ({ json: vi.fn() }));

const config = {
  url: "http://local.example",
  key: "private-token",
  username: "machine",
  password: "machine-pass",
  deviceid: "nDevice",
  accountid: "account",
  tunnelid: "tunnel-id",
  profile: "def123",
};

beforeEach(() => {
  clearNetworkExtraSessions();
  json.mockReset();
});

const mock = (responses) =>
  json.mockImplementation(async (_, path) => {
    if (!Object.hasOwn(responses, path)) throw new ReaderError("missing");
    return responses[path];
  });

describe("network security read-only readers", () => {
  it("uses fixed Tailscale API host, does not expose device identity, keys or subnet routes", async () => {
    mock({
      "/api/v2/device/nDevice": {
        os: "linux",
        authorized: true,
        connectedToControl: false,
        keyExpiryDisabled: false,
        updateAvailable: false,
        lastSeen: "2027-01-01T00:00:00Z",
        expires: "2027-02-01T00:00:00Z",
        user: "private@x.test",
        name: "private-host",
        machineKey: "mkey:private",
        addresses: ["192.168.0.2"],
      },
      "/api/v2/device/nDevice/routes": { advertisedRoutes: ["192.168.0.0/16"], enabledRoutes: [] },
    });
    const data = await networkSecurityReaders.tailscale.read(config);
    expect(
      json.mock.calls.every(
        ([widget, , options]) => widget.url === "https://api.tailscale.com" && options.strictTLS === true,
      ),
    ).toBe(true);
    expect(data.sections.networkTailRoutes.map(({ value }) => value)).toEqual([1, 0]);
    expect(data.sections.networkTailDevice.find(({ key }) => key === "networkControlConnected").booleanValue).toBe(
      false,
    );
    expect(JSON.stringify(data)).not.toMatch(/private|192\.168|nDevice/);
  });
  it("does not construct paths from malformed IDs", async () => {
    const data = await networkSecurityReaders.tailscale.read({ ...config, deviceid: "../private" });
    expect(json).not.toHaveBeenCalled();
    expect(data.sections.networkTailDevice).toBeNull();
    expect(data.sections.networkTailRoutes).toBeNull();
  });
  it("Gluetun legacy GET fallback, actual zero, no addresses or ports exposed", async () => {
    mock({
      "/v1/openvpn/status": { status: "running" },
      "/v1/dns/status": { status: "stopped" },
      "/v1/publicip/ip": { public_ip: "100.64.1.1", country: "Poland", region: "Masovia" },
      "/v1/portforward": { port: 62000, ports: [62000, 62000, 0] },
    });
    const data = await networkSecurityReaders.gluetun.read({ ...config, version: 2 });
    expect(data.sections.networkVpnStatus.map(({ valueKey }) => valueKey)).toEqual([
      "networkState_running",
      "networkState_stopped",
    ]);
    expect(data.sections.networkVpnPorts[0].value).toBe(1);
    expect(JSON.stringify(data)).not.toMatch(/100\.64|62000/);
    expect(json.mock.calls.every(([, , opt]) => opt.headers["X-API-Key"] === "private-token" && !opt.body)).toBe(true);
  });
  it("Cloudflare returns connector/connection counts, never API IDs or origin IP", async () => {
    mock({
      "/client/v4/accounts/account/cfd_tunnel/tunnel-id": {
        success: true,
        result: { status: "healthy", id: "private-tunnel" },
      },
      "/client/v4/accounts/account/cfd_tunnel/tunnel-id/connections": {
        success: true,
        result: [
          {
            arch: "linux_amd64",
            id: "private-connector",
            conns: [
              {
                id: "private-conn",
                colo_name: "WAW",
                client_version: "2026.1",
                is_pending_reconnect: false,
                origin_ip: "192.168.0.5",
                opened_at: "2027-01-01T00:00:00Z",
              },
              { id: "other", colo_name: "WAW", is_pending_reconnect: true },
            ],
          },
        ],
      },
    });
    const data = await networkSecurityReaders.cloudflared.read({ ...config, networkRowCount: 1 });
    expect(data.sections.networkTunnelSummary.find(({ key }) => key === "networkActiveConnections").value).toBe(1);
    expect(data.sections.networkTunnelConnections).toHaveLength(1);
    expect(data.sections.networkTunnelConnections[0]).toMatchObject({
      publicName: "WAW",
      valueKey: "networkState_active",
    });
    expect(JSON.stringify(data)).not.toMatch(/private-|192\.168/);
    expect(
      json.mock.calls.every(
        ([widget, , options]) => widget.url === "https://api.cloudflare.com" && options.strictTLS === true,
      ),
    ).toBe(true);
  });
  it("CrowdSec login is server-side; only bounded scenario counts and not raw evidence", async () => {
    mock({
      "/v1/watchers/login": { token: "jwt-secret", expire: "2099-01-01T00:00:00Z" },
      "/v1/alerts?limit=500&since=24h&with_decisions=false&include_capi=false": [
        {
          scenario: "crowdsecurity/http-probing",
          simulated: false,
          events_count: 7,
          events: [{ raw: "secret log" }],
          source: { ip: "192.168.0.8" },
        },
        { scenario: "custom/private-host", simulated: true, events_count: 3, message: "private message" },
      ],
    });
    const data = await networkSecurityReaders.crowdsec.read(config);
    expect(data.sections.networkAlertSummary.find(({ key }) => key === "networkAlertEvents").value).toBe(10);
    expect(data.sections.networkAlertScenarios).toEqual([
      { id: "0", publicName: "crowdsecurity/http-probing", value: 1 },
      { id: "1", key: "networkOtherScenarios", value: 1 },
    ]);
    expect(JSON.stringify(data)).not.toMatch(/jwt-secret|private-host|192\.168|secret log|private message/);
    expect(json.mock.calls.filter(([, , opt]) => opt.body)).toHaveLength(1);
  });
  it("NextDNS queries only current configured profile on fixed host; filters types and keeps zero", async () => {
    mock({
      "/profiles/def123/analytics/status?from=-1d&limit=100": {
        data: [
          { status: "blocked", queries: 0 },
          { status: "default", queries: 12 },
          { status: "private.example", queries: 5 },
        ],
      },
      "/profiles/def123/analytics/protocols?from=-1d&limit=100": { data: [{ protocol: "DNS-over-TLS", queries: 10 }] },
      "/profiles/def123/analytics/queryTypes?from=-1d&limit=100": { data: [{ type: 1, name: "A", queries: 10 }] },
      "/profiles/def123/analytics/encryption?from=-1d&limit=100": { data: [{ encrypted: false, queries: 0 }] },
      "/profiles/def123/analytics/dnssec?from=-1d&limit=100": { data: [{ validated: true, queries: 5 }] },
    });
    const data = await networkSecurityReaders.nextdns.read(config);
    expect(data.sections.networkNextdnsStatus.map(({ value }) => value)).toEqual([12, 0]);
    expect(data.sections.networkNextdnsEncryption[0].value).toBe(0);
    expect(data.sections.networkNextdnsTypes[0].publicName).toBe("A");
    expect(JSON.stringify(data)).not.toMatch(/private\.example|def123/);
    expect(
      json.mock.calls.every(
        ([widget, , opt]) => widget.url === "https://api.nextdns.io" && opt.headers["X-Api-Key"] === "private-token",
      ),
    ).toBe(true);
  });
  it("honors independent switches and does not invent missing fields", async () => {
    const data = await networkSecurityReaders.nextdns.read({
      ...config,
      networkNextdnsStatus: false,
      networkNextdnsProtocols: false,
      networkNextdnsTypes: false,
      networkNextdnsEncryption: false,
      networkNextdnsDnssec: false,
    });
    expect(json).not.toHaveBeenCalled();
    expect(data.sections.networkNextdnsStatus).toBeUndefined();
    json.mockRejectedValue(new ReaderError("down"));
    expect((await networkSecurityReaders.gluetun.read(config)).sections.networkVpnStatus).toBeNull();
  });
});
