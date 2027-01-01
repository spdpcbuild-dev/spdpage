import { json } from "./ask";
import { networkCount, networkEnabled } from "./network-settings";

import { mark, ReaderError } from "spdpage/gaming/reader";

const finite = (value) =>
  (typeof value === "number" || (typeof value === "string" && value.trim())) && Number.isFinite(Number(value))
    ? Number(value)
    : null;
const safeText = (value) => (typeof value === "string" ? value.slice(0, 120) : null);
const flag = (value) => (typeof value === "boolean" ? value : null);
const array = (value) => {
  if (!Array.isArray(value)) throw new ReaderError("missing");
  return value;
};
const timestamp = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}T/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  !value.startsWith("0001-")
    ? value
    : null;
const epoch = (value) => {
  const num = finite(value);
  return num !== null && num > 0 && num < 253402300800 ? new Date(num * 1000).toISOString() : null;
};
const metric = (key, value, unit) => ({ id: key, key, value: finite(value), unit });
const metrics = (fields) => fields.filter((row) => row.value !== null);
const enabled = (widget, option) => networkEnabled(widget, option);
const section = async (widget, option, read) => {
  if (!enabled(widget, option)) return undefined;
  try {
    return await read();
  } catch {
    return null;
  }
};
const bearer = (widget) => ({ Authorization: `Bearer ${widget.key ?? ""}` });
const basic = (widget) => ({
  ...widget.headers,
  ...(widget.username && widget.password
    ? { Authorization: `Basic ${Buffer.from(`${widget.username}:${widget.password}`).toString("base64")}` }
    : {}),
});

// Login sessions stay server-side and are keyed by URL AND credentials. Expired
// or rejected tokens are discarded. Concurrent tiles share one in-flight login.
const sessions = new Map();
export function clearNetworkExtraSessions() {
  sessions.clear();
}
export async function authenticated(widget, kind, login, read) {
  const cacheKey = mark(JSON.stringify([kind, widget.url, widget.key, widget.username, widget.password]));
  async function getSession() {
    const known = sessions.get(cacheKey);
    if (known?.pending) return known.pending;
    if (known?.expires > Date.now()) return known.token;
    const pending = login()
      .then(({ token, expires }) => {
        if (typeof token !== "string" || !token) throw new ReaderError("key");
        sessions.set(cacheKey, { token, expires: Number.isFinite(expires) ? expires : Date.now() });
        return token;
      })
      .catch((error) => {
        sessions.delete(cacheKey);
        throw error;
      });
    if (sessions.size >= 128 && !sessions.has(cacheKey)) sessions.delete(sessions.keys().next().value);
    sessions.set(cacheKey, { pending });
    return pending;
  }
  const token = await getSession();
  try {
    return await read(token);
  } catch (error) {
    if (error.reason !== "key") throw error;
    if (sessions.get(cacheKey)?.token === token) sessions.delete(cacheKey);
    return read(await getSession());
  }
}
function piQuery(widget, path) {
  if (!widget.key) return json(widget, path);
  return authenticated(
    widget,
    "pihole",
    async () => {
      const { session } = await json(widget, "/api/auth", { body: { password: widget.key } });
      if (!session?.valid || !session.sid) throw new ReaderError("key");
      return { token: session.sid, expires: Date.now() + Math.max(0, (finite(session.validity) ?? 0) * 1000 - 1000) };
    },
    (sid) => json(widget, path, { headers: { "X-FTL-SID": sid } }),
  );
}
const dnsHistoryRows = (history, count) =>
  array(history)
    .map((item) => ({
      id: epoch(item.timestamp) ?? "",
      date: epoch(item.timestamp),
      value: finite(item.total),
      other: finite(item.blocked),
    }))
    .filter(({ date }) => date)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-count);
const pihole = {
  async read(widget) {
    const v6 = Number(widget.version) >= 6;
    const count = networkCount(widget);
    const wantsSummary = enabled(widget, "networkDnsSummary") || (v6 && enabled(widget, "networkDnsTypes"));
    const summary = wantsSummary
      ? (v6
          ? piQuery(widget, "/api/stats/summary")
          : json(widget, `/admin/api.php?summaryRaw&auth=${encodeURIComponent(widget.key ?? "")}`)
        ).catch(() => null)
      : Promise.resolve(null);
    const data = await summary;
    return {
      sections: {
        networkDnsSummary: await section(widget, "networkDnsSummary", async () => {
          if (!data) throw new ReaderError("down");
          const q = v6 ? data.queries : data;
          if (!q) throw new ReaderError("missing");
          return metrics([
            metric("networkTotalQueries", v6 ? q.total : q.dns_queries_today),
            metric("networkBlocked", v6 ? q.blocked : q.ads_blocked_today),
            metric("networkBlockedPercent", v6 ? q.percent_blocked : q.ads_percentage_today, "%"),
            metric("networkCached", v6 ? q.cached : q.queries_cached),
            metric("networkForwarded", v6 ? q.forwarded : q.queries_forwarded),
            metric("networkUniqueDomains", v6 ? q.unique_domains : q.unique_domains),
            metric("networkClientCount", v6 ? data.clients?.active : data.unique_clients),
            metric("networkFrequency", v6 ? q.frequency : null, "/s"),
          ]);
        }),
        networkDnsTypes: v6
          ? await section(widget, "networkDnsTypes", async () => {
              if (!data?.queries?.types) throw new ReaderError("missing");
              const knownTypes = [
                "A",
                "AAAA",
                "ANY",
                "SRV",
                "SOA",
                "PTR",
                "TXT",
                "NAPTR",
                "MX",
                "DS",
                "RRSIG",
                "DNSKEY",
                "NS",
                "SVCB",
                "HTTPS",
                "OTHER",
              ];
              return knownTypes
                .map((name) => ({ id: name, name, value: finite(data.queries.types[name]) }))
                .filter(({ value }) => value !== null)
                .sort((a, b) => b.value - a.value)
                .slice(0, count);
            })
          : undefined,
        networkDnsHistory: v6
          ? await section(widget, "networkDnsHistory", async () => {
              const result = await piQuery(widget, "/api/history");
              return dnsHistoryRows(result.history, count);
            })
          : undefined,
      },
    };
  },
};

const technitium = {
  async read(widget) {
    const range = ["LastHour", "LastDay", "LastWeek", "LastMonth", "LastYear"].includes(widget.range)
      ? widget.range
      : "LastHour";
    const params = new URLSearchParams({ token: widget.key ?? "", utc: "true", type: range });
    if (widget.node) params.set("node", widget.node);
    const data =
      enabled(widget, "networkDnsSummary") || enabled(widget, "networkDnsHistory")
        ? await json(widget, `/api/dashboard/stats/get?${params}`)
            .then((result) => (result.status === "ok" ? result.response : null))
            .catch(() => null)
        : null;
    return {
      sections: {
        networkDnsSummary: await section(widget, "networkDnsSummary", async () => {
          if (!data?.stats) throw new ReaderError("missing");
          const s = data.stats;
          return metrics([
            metric("networkTotalQueries", s.totalQueries),
            metric("networkNoError", s.totalNoError),
            metric("networkServerFailure", s.totalServerFailure),
            metric("networkNxDomain", s.totalNxDomain),
            metric("networkRefused", s.totalRefused),
            metric("networkAuthoritative", s.totalAuthoritative),
            metric("networkRecursive", s.totalRecursive),
            metric("networkCached", s.totalCached),
            metric("networkBlocked", s.totalBlocked),
            metric("networkDropped", s.totalDropped),
            metric("networkClientCount", s.totalClients),
            metric("networkZones", s.zones),
            metric("networkCacheEntries", s.cachedEntries),
          ]);
        }),
        networkDnsHistory: await section(widget, "networkDnsHistory", async () => {
          const chart = data?.mainChartData;
          const labels = array(chart?.labels);
          const datasets = array(chart?.datasets);
          const total = array(datasets.find((item) => item.label === "Total")?.data);
          const blocked = datasets.find((item) => item.label === "Blocked")?.data;
          if (total.length !== labels.length) throw new ReaderError("missing");
          return labels
            .map((label, index) => ({
              id: String(index),
              date: timestamp(label),
              value: finite(total[index]),
              other: Array.isArray(blocked) && blocked.length === labels.length ? finite(blocked[index]) : null,
            }))
            .filter(({ date }) => date)
            .slice(-networkCount(widget));
        }),
      },
    };
  },
};

const knownStatus = (value) => (["enabled", "disabled", "warning"].includes(value) ? value : null);
const proxyStatus = (value) => (value === true ? "enabled" : value === false ? "disabled" : null);
const nameIfAllowed = (widget, value) => (enabled(widget, "networkNames") ? safeText(value) : null);
const traefik = {
  async read(widget) {
    const get = (path) => json(widget, path, { headers: basic(widget) });
    return {
      sections: {
        networkProxyOverview: await section(widget, "networkProxyOverview", async () => {
          const overview = await get("/api/overview");
          return ["http", "tcp", "udp"]
            .flatMap((protocol) =>
              ["routers", "services", "middlewares"].map((kind) => ({
                id: `${protocol}-${kind}`,
                prefix: protocol.toUpperCase(),
                key: `network_${kind}`,
                value: finite(overview[protocol]?.[kind]?.total),
              })),
            )
            .filter(({ value }) => value !== null);
        }),
        networkProxyHosts: await section(widget, "networkProxyHosts", async () => {
          const items = array(await get("/api/http/routers"));
          return items
            .map((item, index) => ({
              id: String(index),
              name: nameIfAllowed(widget, item.name),
              status: knownStatus(item.status),
              note: safeText(item.provider),
              tls: item.tls != null,
            }))
            .sort((a, b) => Number(a.status === "enabled") - Number(b.status === "enabled"))
            .slice(0, networkCount(widget));
        }),
        networkProxyServices: await section(widget, "networkProxyServices", async () => {
          const items = array(await get("/api/http/services"));
          return items
            .map((item, index) => ({
              id: String(index),
              name: nameIfAllowed(widget, item.name),
              status: knownStatus(item.status),
              note: safeText(item.provider),
            }))
            .sort((a, b) => Number(a.status === "enabled") - Number(b.status === "enabled"))
            .slice(0, networkCount(widget));
        }),
      },
    };
  },
};

function npmQuery(widget, path) {
  return authenticated(
    widget,
    "npm",
    async () => {
      const data = await json(widget, "/api/tokens", { body: { identity: widget.username, secret: widget.password } });
      return { token: data.token, expires: Date.parse(data.expires) - 30_000 };
    },
    (token) => json(widget, path, { headers: { Authorization: `Bearer ${token}` } }),
  );
}
const domain = (name) => (typeof name === "string" && /^(?:\*\.)?[a-z0-9._-]{1,253}$/i.test(name) ? name : null);
const npm = {
  async read(widget) {
    return {
      sections: {
        networkProxyHosts: await section(widget, "networkProxyHosts", async () =>
          array(await npmQuery(widget, "/api/nginx/proxy-hosts"))
            .map((item, index) => ({
              id: String(index),
              name: nameIfAllowed(widget, domain(item.domain_names?.[0])),
              status: proxyStatus(flag(item.enabled)),
              tls: finite(item.certificate_id) !== null ? finite(item.certificate_id) > 0 : null,
              online: flag(item.meta?.nginx_online),
            }))
            .sort((a, b) => Number(a.status === "enabled") - Number(b.status === "enabled"))
            .slice(0, networkCount(widget)),
        ),
        networkCertificates: await section(widget, "networkCertificates", async () =>
          array(await npmQuery(widget, "/api/nginx/certificates"))
            .map((item, index) => ({
              id: String(index),
              name: nameIfAllowed(widget, domain(item.domain_names?.[0])),
              expires: timestamp(item.expires_on),
            }))
            .filter(({ expires }) => expires)
            .sort((a, b) => a.expires.localeCompare(b.expires))
            .slice(0, networkCount(widget)),
        ),
      },
    };
  },
};

const deviceRows = (widget, devices, kind) =>
  devices
    .map((device, index) => ({
      id: String(index),
      name: nameIfAllowed(widget, kind === "netbird" ? device.name : device.givenName),
      online: flag(kind === "netbird" ? device.connected : device.online),
      date: timestamp(kind === "netbird" ? device.last_seen : device.lastSeen),
      ...(kind === "netbird"
        ? {
            expired: flag(device.login_expired),
            note: [safeText(device.os), safeText(device.version)].filter(Boolean).join(" · ") || null,
          }
        : {
            expires: timestamp(device.expiry),
            value: Array.isArray(device.approvedRoutes) ? device.approvedRoutes.length : null,
          }),
    }))
    .sort((a, b) => Number(a.online === true) - Number(b.online === true))
    .slice(0, networkCount(widget));

const deviceReader = (kind) => ({
  async read(widget) {
    const data =
      enabled(widget, "networkDeviceSummary") || enabled(widget, "networkDeviceList")
        ? await json(widget, kind === "netbird" ? "/api/peers" : "/api/v1/node", {
            headers: kind === "netbird" ? { Authorization: `Token ${widget.key ?? ""}` } : bearer(widget),
          })
            .then((response) => array(kind === "netbird" ? response : response.nodes))
            .catch(() => null)
        : null;
    return {
      sections: {
        networkDeviceSummary: await section(widget, "networkDeviceSummary", async () => {
          if (!data) throw new ReaderError("missing");
          const online = kind === "netbird" ? "connected" : "online";
          const statuses = data.map((device) => flag(device[online]));
          return metrics([
            metric("networkDevices", data.length),
            metric("networkOnline", statuses.filter((v) => v === true).length),
            metric("networkOffline", statuses.filter((v) => v === false).length),
            metric("networkUnknown", statuses.filter((v) => v === null).length),
            metric(
              "networkExpired",
              kind === "netbird" && data.every((device) => flag(device.login_expired) !== null)
                ? data.filter((device) => device.login_expired).length
                : null,
            ),
          ]);
        }),
        networkDeviceList: await section(widget, "networkDeviceList", async () => {
          if (!data) throw new ReaderError("missing");
          return deviceRows(widget, data, kind);
        }),
      },
    };
  },
});

export const networkExtraReaders = {
  pihole,
  technitium,
  traefik,
  npm,
  netbird: deviceReader("netbird"),
  headscale: deviceReader("headscale"),
};
