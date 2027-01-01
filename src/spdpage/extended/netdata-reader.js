// Read-only local Agent/Parent REST API. Never accept a destination URL from a browser.
// https://learn.netdata.cloud/docs/developer-and-contributor-corner/rest-api/queries/
import { compactNetdataFields, localNode, netdataPeriod, selectedHosts } from "./netdata";
import { parseNetdataAgents } from "./netdata-agents";
import { trafficBitsScale } from "./netdata-units";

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
// v1 uses hostname/guid/reachable; the official v2/v3 nodes contract uses
// nm/mg/nd/state, with agents[0] identifying the queried local Agent.
// https://github.com/netdata/netdata/blob/master/src/web/api/netdata-swagger.yaml
const exact = (value) =>
  safeHostSegment(value) && /^[\w.-]+$/.test(value) && !/^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(value);
const idOf = (value) => (exact(value) ? value : "");
const sameId = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
function inventory(info, modern) {
  const agent = Array.isArray(modern?.agents) ? modern.agents[0] : null;
  const localGuid = idOf(info?.uid) || idOf(agent?.mg);
  const localId = idOf(agent?.nd);
  const old = Array.isArray(info?.mirrored_hosts_status) ? info.mirrored_hosts_status : [];
  const legacy = Array.isArray(info?.mirrored_hosts) ? info.mirrored_hosts.filter((v) => typeof v === "string") : [];
  const nodes = [];
  const insert = (node) => {
    const { machine, cloud, name, local, state, modernRow } = node;
    if (!name || (!local && !machine && !cloud && !safeHostSegment(name))) return;
    const matches = nodes.filter(
      (entry) =>
        (entry.local && local) ||
        sameId(entry.machine, machine) ||
        sameId(entry.cloud, cloud) ||
        (!entry.machine && !entry.cloud && !machine && !cloud && entry.name === name),
    );
    const match = matches.length === 1 ? matches[0] : null;
    if (match) {
      // The node list can report a newer state/name. Keep known GUID and local identity.
      (match.aliases ??= []).push(name);
      match.machine ||= machine;
      match.cloud ||= cloud;
      match.local ||= local;
      if (modernRow) match.name = name;
      if (state !== "unknown" && (modernRow || match.state === "unknown")) match.state = state;
    } else if (!matches.length) nodes.push({ ...node, aliases: [name] });
  };
  old.forEach((row) => {
    const machine = idOf(row?.guid);
    const cloud = idOf(row?.node_id);
    const local = localGuid ? sameId(machine, localGuid) : row?.hops === 0;
    insert({
      machine,
      cloud,
      name: str(row?.hostname) || machine || cloud,
      local,
      state: local || row?.reachable === true ? "online" : row?.reachable === false ? "offline" : "unknown",
    });
  });
  (Array.isArray(modern?.nodes) ? modern.nodes : []).forEach((row) => {
    const machine = idOf(row?.mg);
    const cloud = idOf(row?.nd);
    const local = localGuid
      ? sameId(machine, localGuid) || sameId(cloud, localId)
      : localId
        ? sameId(cloud, localId)
        : row?.hops === 0;
    insert({
      machine,
      cloud,
      name: str(row?.nm) || machine || cloud,
      local,
      modernRow: true,
      state:
        local || row?.state === "reachable"
          ? "online"
          : ["stale", "offline"].includes(row?.state)
            ? "offline"
            : "unknown",
    });
  });
  if (!nodes.some((n) => n.local)) {
    const name = str(agent?.nm) || str(info?.hostname) || legacy[0] || localNode;
    insert({ machine: localGuid, cloud: localId, name, local: true, state: "online" });
  }
  legacy.forEach((name) => {
    if (!nodes.some((n) => n.aliases.includes(name)) && safeHostSegment(name))
      insert({ machine: "", cloud: "", name, local: false, state: "unknown" });
  });
  // An old name-only row can be upgraded only if exactly one discovered identity
  // has that name. Equal names of distinct machine GUIDs must remain separate.
  return nodes
    .filter((node) => {
      if (node.local || node.machine || node.cloud) return true;
      const identified = nodes.filter((other) => (other.machine || other.cloud) && other.aliases.includes(node.name));
      if (identified.length === 1) {
        identified[0].aliases.push(node.name);
        return false;
      }
      return identified.length === 0;
    })
    .sort((a, b) => Number(b.local) - Number(a.local));
}
const canonicalId = (node) => (node.local ? localNode : node.machine || node.cloud || node.name);
const discovery = (widget) =>
  cache(widget, "nodes", 15_000, async () => {
    const [legacy, latest] = await Promise.allSettled([read(widget, "/api/v1/info"), read(widget, "/api/v3/nodes")]);
    const info =
      legacy.status === "fulfilled" && legacy.value && typeof legacy.value === "object" && !Array.isArray(legacy.value)
        ? legacy.value
        : null;
    let modern = latest.status === "fulfilled" && Array.isArray(latest.value?.nodes) ? latest.value : null;
    const transportDown =
      legacy.status === "rejected" &&
      legacy.reason?.reason === "down" &&
      latest.status === "rejected" &&
      latest.reason?.reason === "down";
    if (!modern && !transportDown) {
      try {
        const v2 = await read(widget, "/api/v2/nodes");
        if (Array.isArray(v2?.nodes)) modern = v2;
      } catch {
        /* Older Agents need only v1. */
      }
    }
    if (!info && !modern) throw new ReaderError(transportDown ? "down" : "denied");
    return inventory(info, modern);
  });
const allIds = (node) =>
  [canonicalId(node), ...(!node.local ? [node.machine, node.cloud, ...node.aliases] : [])].filter(Boolean);
const resolve = (nodes, id) => {
  const matching = nodes.filter((node) => allIds(node).includes(id));
  if (matching.length !== 1) throw new ReaderError("denied");
  return matching[0];
};
export function normalizeHosts(info, modern) {
  if ((!info || typeof info !== "object") && !Array.isArray(modern?.nodes)) throw new ReaderError("denied");
  return inventory(info, modern).map((node) => ({ id: canonicalId(node), name: node.name, state: node.state }));
}
const extraPrefix = "@agent:";
const configuredAgents = (widget) =>
  parseNetdataAgents(widget.netdataAgents)
    .agents.filter((agent) => agent.url !== String(widget.url ?? "").replace(/\/+$/, ""))
    .map((agent) => ({ ...agent, id: extraPrefix + mark(agent.url) }));
const localAgent = (agent) => ({ url: agent.url }); // deliberately no primary credentials or settings
const resolveExtra = (widget, host) => {
  if (!String(host).startsWith(extraPrefix)) return null;
  const found = configuredAgents(widget).find((agent) => agent.id === host);
  if (!found) throw new ReaderError("denied");
  return localAgent(found);
};
export async function netdataHosts(widget) {
  const extra = configuredAgents(widget);
  const main = discovery(widget).then((nodes) => {
    const saved = selectedHosts(widget.netdataHosts);
    return nodes.map((node) => {
      const canonical = canonicalId(node);
      const existing = saved.find(
        (id) => allIds(node).includes(id) && nodes.filter((n) => allIds(n).includes(id)).length === 1,
      );
      return { id: existing ?? canonical, name: node.name, state: node.state };
    });
  });
  const agents = Promise.all(
    extra.map(async (agent) => {
      try {
        const nodes = await discovery(localAgent(agent));
        const local = nodes.find((node) => node.local);
        return { id: agent.id, name: agent.name, state: local?.state ?? "unknown" };
      } catch (error) {
        return { id: agent.id, name: agent.name, state: error.reason === "down" ? "offline" : "unknown" };
      }
    }),
  );
  if (!extra.length) return main;
  const [primary, additional] = await Promise.all([
    main.catch(() => [{ id: localNode, name: localNode, state: "unknown" }]),
    agents,
  ]);
  return [...primary, ...additional];
}
async function hostPath(widget, host) {
  const nodes = await discovery(widget);
  const found = resolve(nodes, host);
  if (found.local) return "";
  const identifier = found.machine || found.cloud || found.name;
  if (!safeHostSegment(identifier)) throw new ReaderError("denied");
  return `/host/${encodeURIComponent(identifier)}`;
}
// v3/v2 selectors accept machine GUID, node ID or hostname. Scope must be exact,
// and a name is safe only when it uniquely identifies a discovered node.
async function scopedNode(widget, host) {
  const nodes = await discovery(widget);
  const found = resolve(nodes, host);
  const scope = found.machine || found.cloud || found.name;
  if (
    !exact(scope) ||
    nodes.filter((n) => allIds(n).includes(scope) || n.machine === scope || n.cloud === scope).length !== 1
  )
    throw new ReaderError("denied");
  return scope;
}
async function scopedRead(widget, path, query) {
  try {
    return await read(widget, `/api/v3/${path}`, query);
  } catch (error) {
    if (!["missing", "denied"].includes(error.reason)) throw error;
    return read(widget, `/api/v2/${path}`, query);
  }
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
export async function netdataCatalog(widget, host) {
  const extra = resolveExtra(widget, host);
  if (extra) return netdataCatalog(extra, localNode);
  return cache(widget, `catalog:${host}`, 5 * MINUTE, async () => {
    const prefix = await hostPath(widget, host);
    try {
      return normalizeCatalog(await read(widget, `${prefix}/api/v1/charts`));
    } catch (error) {
      if (!["missing", "denied"].includes(error.reason)) throw error;
      return normalizeCatalog(
        await scopedRead(widget, "contexts", {
          scope_nodes: await scopedNode(widget, host),
          nodes: await scopedNode(widget, host),
        }),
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
  const extra = resolveExtra(widget, host);
  if (extra) return netdataSeries(extra, localNode, chart, history, period);
  const catalog = await netdataCatalog(widget, host);
  const meta = catalog.find(({ id }) => id === chart);
  if (!meta) throw new ReaderError("missing");
  const span = history ? netdataPeriod(period) : 15;
  return cache(
    widget,
    `data:${JSON.stringify([host, chart, history, span])}`,
    span <= 600 ? 1000 : 15_000,
    async () => {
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
          await scopedRead(widget, "data", {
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
    },
  );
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
// Netdata's system.net is the physical-interface aggregate. Only known rate units
// are converted, never a negotiated link speed or a cumulative byte counter.
export function compactTraffic(series) {
  const unknown = { rx: null, tx: null };
  if (!series || !Array.isArray(series.dimensions)) return unknown;
  const scale = trafficBitsScale(series.units);
  if (!scale || !series.points?.length) return unknown;
  const row = series.points.at(-1);
  const direction = (id) => {
    const matches = series.dimensions.flatMap((name, index) =>
      String(name)
        .match(/(?:^|[|:.,/ ])(received|sent)$/i)?.[1]
        ?.toLowerCase() === id
        ? [index]
        : [],
    );
    if (matches.length !== 1) return null;
    const value = row[matches[0] + 1];
    return Number.isFinite(value) ? Math.abs(value) * scale : null;
  };
  return { rx: direction("received"), tx: direction("sent") };
}
export async function netdataSummary(widget) {
  const fields = compactNetdataFields(widget.fields, widget.netdataTrafficUnit);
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
  let traffic = { rx: null, tx: null };
  if (fields.includes("rx") || fields.includes("tx")) {
    try {
      traffic = compactTraffic(await netdataSeries(widget, localNode, "system.net", false));
    } catch {
      /* missing metric is unavailable, not zero */
    }
  }
  return { ...Object.fromEntries(values), ...traffic };
}
