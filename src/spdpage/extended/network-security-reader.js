import { json } from "./ask";
import { authenticated } from "./network-extra-reader";
import { networkCount, networkEnabled } from "./network-settings";

import { ReaderError } from "spdpage/gaming/reader";

const finite = (value) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);
const safeText = (value) => (typeof value === "string" && value.trim() ? value.slice(0, 100) : null);
const bool = (value) => (typeof value === "boolean" ? value : null);
const date = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}T/.test(value) &&
  !value.startsWith("0001-") &&
  Number.isFinite(Date.parse(value))
    ? value
    : null;
const valid = (value) => typeof value === "string" && /^[a-zA-Z0-9_-]+$/.test(value) && value.length <= 128;
const arr = (value) => {
  if (!Array.isArray(value)) throw new ReaderError("missing");
  return value;
};
const record = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ReaderError("missing");
  return value;
};
const needId = (input) => {
  const value = typeof input === "number" && Number.isSafeInteger(input) ? String(input) : input;
  if (!valid(value)) throw new ReaderError("missing");
  return encodeURIComponent(value);
};
const metric = (key, value, extra = {}) => ({ id: key, key, value: finite(value), ...extra });
const copy = (key, value) => ({ id: key, key, textValue: safeText(value) });
const state = (key, value) => ({ id: key, key, booleanValue: bool(value) });
const when = (key, value) => ({ id: key, key, dateValue: date(value) });
const choice = (key, value, known) => ({
  id: key,
  key,
  valueKey: known.includes(value) ? `networkState_${value}` : null,
});
const present = (rows) =>
  rows.filter((row) =>
    [row.value, row.textValue, row.booleanValue, row.dateValue, row.valueKey].some(
      (value) => value !== null && value !== undefined,
    ),
  );
const headers = (widget) => ({ Authorization: `Bearer ${widget.key ?? ""}` });
const section = async (widget, option, reader) => {
  if (!networkEnabled(widget, option)) return undefined;
  try {
    return await reader();
  } catch {
    return null;
  }
};
// Never use user URLs for vendor APIs; service credentials stay server-side.
const vendor = (widget, url, path, optionalHeaders = headers(widget)) =>
  json({ ...widget, url }, path, { headers: optionalHeaders, strictTLS: true });
const tailscale = {
  async read(widget) {
    const path = () => `/api/v2/device/${needId(widget.deviceid)}`;
    const get = (suffix = "") => vendor(widget, "https://api.tailscale.com", path() + suffix);
    return {
      sections: {
        networkTailDevice: await section(widget, "networkTailDevice", async () => {
          const device = record(await get());
          return present([
            state("networkAuthorized", device.authorized),
            state("networkControlConnected", device.connectedToControl),
            state("networkUpdateAvailable", device.updateAvailable),
            state("networkExpiryDisabled", device.keyExpiryDisabled),
            state("networkExternalDevice", device.isExternal),
            state("networkIncomingBlocked", device.blocksIncomingConnections),
            copy("networkOs", device.os),
            copy("networkClientVersion", device.clientVersion),
            when("networkLastSeen", device.lastSeen),
            when("networkCreated", device.created),
            ...(device.keyExpiryDisabled === true ? [] : [when("networkExpires", device.expires)]),
          ]);
        }),
        networkTailRoutes: await section(widget, "networkTailRoutes", async () => {
          const routes = record(await get("/routes"));
          return present([
            metric(
              "networkAdvertisedRoutes",
              Array.isArray(routes.advertisedRoutes) ? routes.advertisedRoutes.length : null,
            ),
            metric("networkEnabledRoutes", Array.isArray(routes.enabledRoutes) ? routes.enabledRoutes.length : null),
          ]);
        }),
      },
    };
  },
};

const gluetun = {
  async read(widget) {
    const auth = {
      ...(widget.key ? { "X-API-Key": widget.key } : {}),
      ...widget.headers,
    };
    const get = (path) => json(widget, path, { headers: auth });
    const statuses = ["running", "stopped", "starting", "stopping"];
    const vpnStatus = () =>
      get("/v1/vpn/status").catch((error) => {
        if (error.reason !== "missing") throw error;
        return get("/v1/openvpn/status"); // legacy GET only
      });
    const portStatus = () => get(Number(widget.version) > 1 ? "/v1/portforward" : "/v1/openvpn/portforwarded");
    return {
      sections: {
        networkVpnStatus: await section(widget, "networkVpnStatus", async () => {
          const [vpn, dns] = await Promise.allSettled([vpnStatus(), get("/v1/dns/status")]);
          if (vpn.status === "rejected" && dns.status === "rejected") throw new ReaderError("down");
          return present([
            choice("networkVpn", vpn.value?.status, statuses),
            choice("networkDnsService", dns.value?.status, statuses),
          ]);
        }),
        networkVpnLocation: await section(widget, "networkVpnLocation", async () => {
          const ip = record(await get("/v1/publicip/ip"));
          return present([copy("networkCountry", ip.country), copy("networkRegion", ip.region)]);
        }),
        networkVpnPorts: await section(widget, "networkVpnPorts", async () => {
          const result = record(await portStatus());
          const ports = Array.isArray(result.ports)
            ? result.ports
            : Number.isInteger(result.port)
              ? [result.port]
              : null;
          if (!ports) throw new ReaderError("missing");
          const unique = new Set(ports.filter((port) => Number.isInteger(port) && port > 0 && port <= 65535));
          // Do not display actual port numbers in the expanded view.
          return [metric("networkForwardedPorts", unique.size)];
        }),
      },
    };
  },
};

const cfStatus = ["inactive", "degraded", "healthy", "down"];
const cloudflared = {
  async read(widget) {
    const path = () => `/client/v4/accounts/${needId(widget.accountid)}/cfd_tunnel/${needId(widget.tunnelid)}`;
    const get = async (suffix = "") => {
      const response = await vendor(widget, "https://api.cloudflare.com", path() + suffix);
      if (response?.success !== true) throw new ReaderError("missing");
      return response.result;
    };
    const connectors =
      networkEnabled(widget, "networkTunnelConnections") || networkEnabled(widget, "networkTunnelSummary")
        ? get("/connections")
            .then(arr)
            .catch(() => null)
        : Promise.resolve(null);
    return {
      sections: {
        networkTunnelSummary: await section(widget, "networkTunnelSummary", async () => {
          const [tunnel, entries] = await Promise.all([get().catch(() => null), connectors]);
          if (!tunnel && entries === null) throw new ReaderError("missing");
          const list = entries?.every((connector) => Array.isArray(connector.conns))
            ? entries.flatMap((connector) => connector.conns)
            : null;
          return present([
            choice("networkTunnelState", tunnel?.status, cfStatus),
            metric("networkConnectorsReturned", entries?.length),
            metric("networkConnectionsReturned", list?.length),
            metric(
              "networkActiveConnections",
              list?.every((conn) => bool(conn.is_pending_reconnect) !== null)
                ? list.filter((conn) => conn.is_pending_reconnect === false).length
                : null,
            ),
            metric(
              "networkPendingReconnect",
              list?.every((conn) => bool(conn.is_pending_reconnect) !== null)
                ? list.filter((conn) => conn.is_pending_reconnect === true).length
                : null,
            ),
          ]);
        }),
        networkTunnelConnections: await section(widget, "networkTunnelConnections", async () => {
          const entries = await connectors;
          if (entries === null || entries.some((connector) => !Array.isArray(connector.conns)))
            throw new ReaderError("missing");
          return entries
            .flatMap((connector) =>
              Array.isArray(connector.conns) ? connector.conns.map((conn) => ({ conn, connector })) : [],
            )
            .slice(0, networkCount(widget))
            .map(({ conn, connector }, index) => ({
              id: String(index),
              publicName:
                typeof conn.colo_name === "string" && /^[A-Z0-9]{2,6}$/.test(conn.colo_name) ? conn.colo_name : null,
              valueKey:
                conn.is_pending_reconnect === true
                  ? "networkState_reconnecting"
                  : conn.is_pending_reconnect === false
                    ? "networkState_active"
                    : null,
              dateValue: date(conn.opened_at),
              note:
                [safeText(conn.client_version ?? connector.version), safeText(connector.arch)]
                  .filter(Boolean)
                  .join(" · ") || null,
            }));
        }),
      },
    };
  },
};

// Existing LAPI machine authentication; only the bounded read endpoint below is queried.
const crowdsecQuery = (widget) =>
  authenticated(
    widget,
    "crowdsec",
    async () => {
      const data = await json(widget, "/v1/watchers/login", {
        headers: { "User-Agent": "Mozilla/5.0" },
        body: { machine_id: widget.username, password: widget.password, scenarios: [] },
      });
      return { token: data.token, expires: Date.parse(data.expire) - 1000 };
    },
    (token) =>
      json(widget, "/v1/alerts?limit=500&since=24h&with_decisions=false&include_capi=false", {
        headers: { Authorization: `Bearer ${token}`, "User-Agent": "Mozilla/5.0" },
      }),
  );
const crowdsec = {
  async read(widget) {
    const data =
      networkEnabled(widget, "networkAlertSummary") || networkEnabled(widget, "networkAlertScenarios")
        ? await crowdsecQuery(widget)
            .then((value) => (value === null ? [] : arr(value)))
            .catch(() => null)
        : null;
    return {
      sections: {
        networkAlertSummary: await section(widget, "networkAlertSummary", async () => {
          if (!data) throw new ReaderError("missing");
          const observed = data.slice(0, 500);
          return present([
            metric("networkAlertsReturned", observed.length, { suffix: data.length >= 500 ? "+" : "" }),
            metric(
              "networkSimulatedAlerts",
              observed.every((alert) => bool(alert.simulated) !== null)
                ? observed.filter((alert) => alert.simulated).length
                : null,
            ),
            metric(
              "networkAlertEvents",
              observed.every((alert) => finite(alert.events_count) !== null)
                ? observed.reduce((sum, alert) => sum + alert.events_count, 0)
                : null,
            ),
          ]);
        }),
        networkAlertScenarios: await section(widget, "networkAlertScenarios", async () => {
          if (!data) throw new ReaderError("missing");
          const counts = new Map();
          for (const alert of data.slice(0, 500)) {
            // Only standard public CrowdSec scenario identifiers may be displayed.
            const name =
              typeof alert.scenario === "string" && /^crowdsecurity\/[a-z0-9_-]{1,80}$/.test(alert.scenario)
                ? alert.scenario
                : "other";
            counts.set(name, (counts.get(name) ?? 0) + 1);
          }
          return [...counts]
            .sort((a, b) => b[1] - a[1])
            .slice(0, networkCount(widget))
            .map(([name, value], index) => ({
              id: String(index),
              ...(name === "other" ? { key: "networkOtherScenarios" } : { publicName: name }),
              value,
            }));
        }),
      },
    };
  },
};

const nextdns = {
  async read(widget) {
    const get = async (endpoint) => {
      const response = await vendor(
        widget,
        "https://api.nextdns.io",
        `/profiles/${needId(widget.profile)}/analytics/${endpoint}?from=-1d&limit=100`,
        { "X-Api-Key": widget.key ?? "" },
      );
      return arr(response.data);
    };
    const breakdown = (items, mapper) =>
      items
        .map(mapper)
        .filter((item) => item?.value !== null && item?.value !== undefined)
        .sort((a, b) => b.value - a.value);
    const known = (value, names) => (names.includes(value) ? value : null);
    return {
      sections: {
        networkNextdnsStatus: await section(widget, "networkNextdnsStatus", async () =>
          breakdown(await get("status"), (item) => {
            const status = known(item.status, ["default", "blocked", "allowed", "error", "rewritten", "relayed"]);
            return status ? metric(`networkState_${status}`, item.queries) : null;
          }),
        ),
        networkNextdnsProtocols: await section(widget, "networkNextdnsProtocols", async () =>
          breakdown(await get("protocols"), (item) => {
            const protocol = known(item.protocol, [
              "UDP",
              "TCP",
              "DNS-over-HTTPS",
              "DNS-over-TLS",
              "DNS-over-HTTP/3",
              "DNS-over-QUIC",
            ]);
            return protocol ? { id: protocol, publicName: protocol, value: finite(item.queries) } : null;
          }),
        ),
        networkNextdnsTypes: await section(widget, "networkNextdnsTypes", async () =>
          breakdown(await get("queryTypes"), (item) =>
            Number.isInteger(item.type) && typeof item.name === "string" && /^[A-Z0-9-]{1,20}$/.test(item.name)
              ? { id: String(item.type), publicName: item.name, value: finite(item.queries) }
              : null,
          ).slice(0, networkCount(widget)),
        ),
        networkNextdnsEncryption: await section(widget, "networkNextdnsEncryption", async () =>
          breakdown(await get("encryption"), (item) =>
            bool(item.encrypted) !== null
              ? metric(item.encrypted ? "networkEncrypted" : "networkUnencrypted", item.queries)
              : null,
          ),
        ),
        networkNextdnsDnssec: await section(widget, "networkNextdnsDnssec", async () =>
          breakdown(await get("dnssec"), (item) =>
            bool(item.validated) !== null
              ? metric(item.validated ? "networkValidated" : "networkUnsigned", item.queries)
              : null,
          ),
        ),
      },
    };
  },
};

export const networkSecurityReaders = { tailscale, gluetun, cloudflared, crowdsec, nextdns };
