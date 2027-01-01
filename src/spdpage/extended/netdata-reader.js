// Read-only local Agent/Parent REST API. Never accept a destination URL from a browser.
// https://learn.netdata.cloud/docs/developer-and-contributor-corner/rest-api/queries/
import { compactNetdataFields, localNode, netdataPeriod } from "./netdata";

import { askLocal, baseOf, jsonOf } from "spdpage/gaming/local";
import { mark, MINUTE, ReaderError } from "spdpage/gaming/reader";

const memory = new Map();
export const forgetNetdata = () => memory.clear();
const safeHostSegment = (host) =>
  typeof host === "string" &&
  host.length > 0 &&
  host.length <= 512 &&
  !/[/\\%?#\x00-\x1f]/.test(host) &&
  host !== "." &&
  host !== "..";
const base = (widget) => {
  const url = new URL(baseOf(widget.url));
  if (url.search || url.hash) throw new ReaderError("address");
  return url.href.replace(/\/+$/, "");
};
const headers = (widget) => ({
  Accept: "application/json",
  ...(widget.username && widget.password
    ? { Authorization: `Basic ${Buffer.from(`${widget.username}:${widget.password}`).toString("base64")}` }
    : widget.key
      ? { Authorization: `Bearer ${widget.key}` }
      : {}),
});
// A bounded cache coalesces polling without silently presenting stale host reachability.
async function cache(widget, id, life, work) {
  const key = `${mark(JSON.stringify([widget.url, widget.username, widget.password, widget.key]))}:${id}`;
  const found = memory.get(key);
  if (found?.pending) return found.pending;
  if (found && Date.now() - found.at < life) return found.value;
  const pending = work().then(
    (value) => {
      memory.delete(key);
      memory.set(key, { at: Date.now(), value });
      if (memory.size > 256)
        for (const [old, item] of memory) {
          if (!item.pending) {
            memory.delete(old);
            if (memory.size <= 256) break;
          }
        }
      return value;
    },
    (error) => {
      memory.delete(key);
      throw error;
    },
  );
  memory.set(key, { pending });
  return pending;
}
let active = 0;
const queue = [];
async function limited(work) {
  if (active >= 4) {
    if (queue.length >= 40) throw new ReaderError("limit");
    await new Promise((resolve) => queue.push(resolve));
  } else active++;
  try {
    return await work();
  } finally {
    if (queue.length) queue.shift()();
    else active--;
  }
}
const read = (widget, path, query) =>
  limited(async () =>
    jsonOf(
      await askLocal(`${base(widget)}${path}${query ? `?${new URLSearchParams(query)}` : ""}`, {
        headers: headers(widget),
      }),
    ),
  );
const str = (v, fallback = "") => (typeof v === "string" ? v : fallback);
const number = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
export function normalizeHosts(info) {
  if (!info || typeof info !== "object") throw new ReaderError("denied");
  const rows = Array.isArray(info.mirrored_hosts_status) ? info.mirrored_hosts_status : [];
  const hosts = rows.flatMap((host) => {
    const name = str(host?.hostname);
    const local = host?.hops === 0 || (typeof info.uid === "string" && host?.guid === info.uid);
    const id = local ? localNode : str(host?.guid) || name;
    return name && (local || safeHostSegment(id))
      ? [
          {
            id,
            name,
            state: local || host.reachable === true ? "online" : host.reachable === false ? "offline" : "unknown",
          },
        ]
      : [];
  });
  const legacy = Array.isArray(info.mirrored_hosts)
    ? info.mirrored_hosts.filter((name) => typeof name === "string")
    : [];
  const localName = hosts.find((host) => host.id === localNode)?.name || str(info.hostname) || legacy[0] || localNode;
  if (!hosts.some((host) => host.id === localNode)) hosts.unshift({ id: localNode, name: localName, state: "online" });
  legacy.forEach((name) => {
    if (!hosts.some((host) => host.name === name) && safeHostSegment(name))
      hosts.push({ id: name, name, state: "unknown" });
  });
  return [...new Map(hosts.map((host) => [host.id, host])).values()];
}
export async function netdataHosts(widget) {
  return normalizeHosts(await cache(widget, "info", 15_000, () => read(widget, "/api/v1/info")));
}
async function hostPath(widget, host) {
  const found = (await netdataHosts(widget)).find((candidate) => candidate.id === host);
  if (!found) throw new ReaderError("denied");
  return host === localNode ? "" : `/host/${encodeURIComponent(found.id)}`;
}
// v3 is a multi-node API on Parents. Always constrain metadata and readings to one exact node.
async function scopedNode(widget, host) {
  const info = await cache(widget, "info", 15_000, () => read(widget, "/api/v1/info"));
  const scope = host === localNode ? str(info.uid) : host;
  if (!scope || !/^[\w.-]+$/.test(scope)) throw new ReaderError("denied");
  return scope;
}
export function normalizeCatalog(payload, kind = "chart") {
  const source = kind === "context" ? payload?.contexts : payload?.charts;
  if (!source || typeof source !== "object" || Array.isArray(source)) throw new ReaderError("denied");
  return Object.entries(source)
    .flatMap(([id, chart]) => {
      if (!chart || typeof chart !== "object" || !id || id.length > 1024) return [];
      return [
        {
          id,
          kind,
          title: str(chart.title, id),
          context: str(chart.context, id),
          family: str(chart.family),
          units: str(chart.units),
          dimensions: Object.keys(chart.dimensions ?? {}),
        },
      ];
    })
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
}
export function netdataCatalog(widget, host) {
  return cache(widget, `catalog:${host}`, 5 * MINUTE, async () => {
    const prefix = await hostPath(widget, host);
    try {
      return normalizeCatalog(await read(widget, `${prefix}/api/v1/charts`));
    } catch (error) {
      if (!["missing", "denied"].includes(error.reason)) throw error;
      return normalizeCatalog(
        await read(widget, "/api/v3/contexts", { scope_nodes: await scopedNode(widget, host) }),
        "context",
      );
    }
  });
}
export function normalizeData(payload, meta) {
  const source = payload?.result ?? payload;
  if (!Array.isArray(source?.labels) || !Array.isArray(source?.data) || source.labels[0] !== "time")
    throw new ReaderError("denied");
  const dimensions = source.labels.slice(1).map((label) => String(label));
  const points = source.data
    .filter((row) => Array.isArray(row) && number(row[0]) !== null)
    .map(([time, ...values]) => [time, ...dimensions.map((_, i) => number(values[i]))])
    .sort((a, b) => a[0] - b[0]);
  return { ...meta, dimensions, points };
}
export async function netdataSeries(widget, host, chart, history, period) {
  const catalog = await netdataCatalog(widget, host);
  const meta = catalog.find(({ id }) => id === chart);
  if (!meta) throw new ReaderError("missing");
  const span = history ? netdataPeriod(period) : 15;
  return cache(widget, `data:${JSON.stringify([host, chart, history, span])}`, 15_000, async () => {
    const prefix = await hostPath(widget, host);
    const params = {
      after: String(-span),
      before: "0",
      points: history ? "60" : "1",
      group: "average",
      format: "json",
    };
    if (meta.kind === "context") {
      // Netdata selectors are simple patterns, never allow a catalog ID to silently broaden the selection.
      if (/[\s*!]/.test(meta.id)) throw new ReaderError("denied");
      const node = await scopedNode(widget, host);
      return normalizeData(
        await read(widget, "/api/v3/data", {
          ...params,
          scope_nodes: node,
          nodes: node,
          scope_contexts: meta.id,
          contexts: meta.id,
          group_by: "instance,dimension",
        }),
        meta,
      );
    }
    return normalizeData(await read(widget, `${prefix}/api/v1/data`, { ...params, chart: meta.id }), meta);
  });
}
export function compactValue(series, kind) {
  const row = series.points.at(-1);
  if (!row) return null;
  const values = row.slice(1);
  if (kind === "cpu") {
    const busy = values.filter((_, index) => series.dimensions[index].toLowerCase() !== "idle");
    return busy.length && busy.every(Number.isFinite)
      ? Math.min(
          100,
          Math.max(
            0,
            busy.reduce((a, b) => a + b, 0),
          ),
        )
      : null;
  }
  const used = values[series.dimensions.indexOf("used")];
  const total = values.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
  return Number.isFinite(used) && values.every(Number.isFinite) && total > 0 ? (used / total) * 100 : null;
}
export async function netdataSummary(widget) {
  const fields = compactNetdataFields(widget.fields);
  const values = await Promise.all(
    ["cpu", "ram"].map(async (key) => {
      if (!fields.includes(key)) return [key, null];
      try {
        return [key, compactValue(await netdataSeries(widget, localNode, `system.${key}`, false), key)];
      } catch {
        return [key, null];
      }
    }),
  );
  return Object.fromEntries(values);
}
