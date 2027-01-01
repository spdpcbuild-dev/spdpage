import { json } from "./ask";
import { networkCount, networkEnabled } from "./network-settings";

import { ReaderError } from "spdpage/gaming/reader";

const arr = (v) => {
  if (!Array.isArray(v)) throw new ReaderError("missing");
  return v;
};
const finite = (v) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
const count = (v) => (typeof v === "string" && /^\d+$/.test(v) ? finite(Number(v)) : finite(v));
const safe = (v) => (typeof v === "string" && v.trim() ? v.slice(0, 100) : null);
const bool = (v) => (typeof v === "boolean" ? v : null);
const date = (v) => (typeof v === "string" && Number.isFinite(Date.parse(v)) && Date.parse(v) > 0 ? v : null);
const metric = (key, value, unit) => ({ id: key, key, value: count(value), unit });
const present = (rows) => rows.filter((row) => row.value !== null);
const bearer = (w) => ({ Authorization: `Bearer ${w.key ?? ""}` });
const name = (w, v) => (networkEnabled(w, "networkNames") ? safe(v) : null);
const section = async (w, key, fn) => {
  if (!networkEnabled(w, key)) return undefined;
  try {
    return await fn();
  } catch {
    return null;
  }
};
const memo = (fn) => {
  let promise;
  return () => (promise ??= Promise.resolve().then(fn));
};

const authentik = {
  async read(w) {
    const get = (path) => json(w, `/api/v3/${path}`, { headers: bearer(w) });
    return {
      sections: {
        networkIdentityCounts: await section(w, "networkIdentityCounts", async () => {
          const endpoints = [
            ["networkApplications", "core/applications"],
            ["networkGroups", "core/groups"],
            ["networkOutpostCount", "outposts/instances"],
          ];
          const values = await Promise.allSettled(
            endpoints.map(async ([key, path]) => metric(key, (await get(`${path}/?page_size=1`))?.pagination?.count)),
          );
          const rows = present(values.filter((v) => v.status === "fulfilled").map((v) => v.value));
          if (!rows.length) throw new ReaderError("missing");
          return rows;
        }),
        networkOutposts: await section(w, "networkOutposts", async () =>
          arr((await get(`outposts/instances/?page_size=${networkCount(w)}`))?.results)
            .slice(0, networkCount(w))
            .map((item, i) => ({
              id: i,
              name: name(w, item.name),
              textValue: ["proxy", "ldap", "radius", "rac"].includes(item.type) ? item.type.toUpperCase() : null,
              value: Array.isArray(item.providers) ? item.providers.length : null,
              detailKey: "networkProviders",
            })),
        ),
      },
    };
  },
};

const netalertx = {
  async read(w) {
    const list = async (option, status) =>
      section(w, option, async () => {
        if (!(Number(w.version) > 1)) throw new ReaderError("missing");
        return arr(await json(w, `/devices/by-status?status=${status}`, { headers: bearer(w) }))
          .slice(0, networkCount(w))
          .map((item, i) => ({
            id: i,
            name: name(w, item.title),
            valueKey: item.favorite === 1 ? "networkFavorite" : null,
          }));
      });
    return {
      sections: {
        networkDiscoveryDown: await list("networkDiscoveryDown", "down"),
        networkDiscoveryNew: await list("networkDiscoveryNew", "new"),
        networkDiscoveryCounts: await section(w, "networkDiscoveryCounts", async () => {
          const path = Number(w.version) > 1 ? "/devices/totals" : "/php/server/devices.php?action=getDevicesTotals";
          const values = arr(await json(w, path, { headers: bearer(w) }));
          if (values.length < 6) throw new ReaderError("missing");
          return present(
            [
              "networkDevices",
              "networkConnectedCount",
              "networkFavorites",
              "networkNewDevices",
              "networkDownAlerts",
              "networkArchived",
            ].map((key, i) => metric(key, values[i])),
          );
        }),
      },
    };
  },
};

const pangolin = {
  async read(w) {
    const get = (path) => {
      if (!w.org || !/^[a-zA-Z0-9_-]+$/.test(String(w.org))) throw new ReaderError("missing");
      const base = /\/api\/v1\/integration\/?$/.test(w.url) || /\/v1\/?$/.test(w.url) ? "" : "/v1";
      return json(w, `${base}/org/${encodeURIComponent(w.org)}/${path}?pageSize=${networkCount(w)}`, {
        headers: bearer(w),
      });
    };
    return {
      sections: {
        networkPangolinSites: await section(w, "networkPangolinSites", async () =>
          arr((await get("sites"))?.data?.sites)
            .slice(0, networkCount(w))
            .map((site, i) => ({
              id: i,
              name: name(w, site.name),
              online: bool(site.online),
              textValue: ["newt", "wireguard", "local"].includes(site.type) ? site.type : null,
              date: date(site.lastPing),
              value:
                finite(site.megabytesIn) !== null && finite(site.megabytesOut) !== null
                  ? (site.megabytesIn + site.megabytesOut) * 1_000_000
                  : null,
              unit: "bytes",
            })),
        ),
        networkPangolinResources: await section(w, "networkPangolinResources", async () =>
          arr((await get("resources"))?.data?.resources)
            .slice(0, networkCount(w))
            .map((resource, i) => ({
              id: i,
              name: name(w, resource.name),
              status: resource.enabled === true ? "enabled" : resource.enabled === false ? "disabled" : null,
              textValue: ["http", "inference", "rdp", "ssh", "tcp", "udp", "vnc"].includes(resource.mode)
                ? resource.mode.toUpperCase()
                : null,
              valueKey:
                resource.health === "healthy" || resource.health === "unhealthy"
                  ? `networkHealth_${resource.health}`
                  : null,
              value: Array.isArray(resource.targets) ? resource.targets.length : null,
              detailKey: "networkTargets",
            })),
        ),
      },
    };
  },
};

const wgeasy = {
  async read(w) {
    const get = memo(async () =>
      arr(
        await json(w, Number(w.version) === 2 ? "/api/client" : "/api/wireguard/client", {
          headers: {
            Authorization:
              w.username && w.password
                ? `Basic ${Buffer.from(`${w.username}:${w.password}`).toString("base64")}`
                : w.password,
          },
        }),
      ),
    );
    const recent = (peer) => {
      const ms = Date.parse(date(peer.latestHandshakeAt));
      const elapsed = Date.now() - ms;
      return Number.isFinite(ms) && elapsed >= 0 && elapsed < (Number(w.threshold) || 2) * 60_000;
    };
    const sum = (items, field) =>
      items.every((p) => finite(p[field]) !== null) ? items.reduce((total, p) => total + p[field], 0) : null;
    return {
      sections: {
        networkWgSummary: await section(w, "networkWgSummary", async () => {
          const peers = await get();
          return present([
            metric("networkDevices", peers.length),
            metric(
              "networkEnabledCount",
              peers.every((p) => bool(p.enabled) !== null) ? peers.filter((p) => p.enabled).length : null,
            ),
            metric(
              "networkRecentHandshakeCount",
              peers.every((p) => "latestHandshakeAt" in p) ? peers.filter(recent).length : null,
            ),
            metric("networkTransferRx", sum(peers, "transferRx"), "bytes"),
            metric("networkTransferTx", sum(peers, "transferTx"), "bytes"),
          ]);
        }),
        networkWgPeers: await section(w, "networkWgPeers", async () =>
          (await get()).slice(0, networkCount(w)).map((p, i) => ({
            id: i,
            name: name(w, p.name),
            status: p.enabled === true ? "enabled" : p.enabled === false ? "disabled" : null,
            valueKey: recent(p) ? "networkRecentHandshake" : null,
            dateValue: date(p.latestHandshakeAt),
            value:
              sum([p], "transferRx") !== null && sum([p], "transferTx") !== null ? p.transferRx + p.transferTx : null,
            unit: "bytes",
          })),
        ),
      },
    };
  },
};

const unifi = {
  async read(w) {
    const get = (path) => {
      if (!w.key) throw new ReaderError("key");
      return json(w, `/proxy/network/integration/v1/${path}`, { headers: { "X-API-KEY": w.key } });
    };
    const site = memo(async () => {
      const data = arr((await get("sites?limit=100"))?.data);
      const selected = data.filter((s) =>
        w.site ? s.name === w.site || s.internalReference === w.site : s.internalReference === "default",
      );
      const choice = selected.length === 1 ? selected[0] : !w.site && data.length === 1 ? data[0] : null;
      if (!choice || !/^[\da-f-]{36}$/i.test(choice.id)) throw new ReaderError("missing");
      return `sites/${encodeURIComponent(choice.id)}`;
    });
    const devices = memo(async () => get(`${await site()}/devices?limit=${networkCount(w)}`));
    return {
      sections: {
        networkUnifiCounts: await section(w, "networkUnifiCounts", async () => {
          const values = await Promise.allSettled([devices(), site().then((path) => get(`${path}/clients?limit=1`))]);
          const rows = present(
            values.map((v, i) =>
              metric(
                i ? "networkClientCount" : "networkDevices",
                v.status === "fulfilled" ? v.value?.totalCount : null,
              ),
            ),
          );
          if (!rows.length) throw new ReaderError("missing");
          return rows;
        }),
        networkUnifiDevices: await section(w, "networkUnifiDevices", async () =>
          arr((await devices())?.data)
            .slice(0, networkCount(w))
            .map((d, i) => ({
              id: i,
              name: name(w, d.name),
              textValue: safe(d.model),
              online: d.state === "ONLINE" ? true : d.state === "OFFLINE" ? false : null,
              valueKey: ["PENDING_ADOPTION", "UPDATING", "GETTING_READY", "ADOPTING"].includes(d.state)
                ? `networkUnifi_${d.state}`
                : null,
            })),
        ),
      },
    };
  },
};
export const networkAdminReaders = { authentik, netalertx, pangolin, wgeasy, unifi };
