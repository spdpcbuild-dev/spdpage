import { drop, json, keep } from "./ask";
import { opsLimit, opsSelection } from "./ops-settings";

import { mark, MINUTE, ReaderError } from "spdpage/gaming/reader";
import { readGotify } from "widgets/gotify/read";

const number = (value) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);
const count = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : null);
const list = (value) => {
  if (!Array.isArray(value)) throw new ReaderError("denied");
  return value;
};
const valueOf = (label, value, unit = "number") => ({ label, value, unit });
const rows = (fields) =>
  fields
    .filter(({ value }) => value !== null && value !== undefined)
    .map((field) => row(field.label, field.label, [field]));
const row = (id, kind, fields) => ({
  id,
  kind,
  fields: fields.filter(({ value }) => value !== null && value !== undefined),
});
const selected = (widget) => new Set(opsSelection(widget.type, widget.opsDetails));
const section = async (id, work) => {
  try {
    return { id, rows: await work() };
  } catch {
    return { id, error: true };
  }
};

const pulseTypeGroups = {
  agents: ["agent", "node"],
  vms: ["vm"],
  systemContainers: ["system-container", "container"],
  appContainers: ["app-container"],
  dockerResources: [
    "docker-host",
    "docker-service",
    "docker-image",
    "docker-volume",
    "docker-network",
    "docker-task",
    "docker-swarm-node",
    "docker-secret",
    "docker-config",
  ],
  kubernetesResources: [
    "k8s-cluster",
    "k8s-node",
    "pod",
    "k8s-deployment",
    "k8s-replicaset",
    "k8s-namespace",
    "k8s-service",
    "k8s-statefulset",
    "k8s-daemonset",
    "k8s-job",
    "k8s-cronjob",
    "k8s-ingress",
    "k8s-endpoint-slice",
    "k8s-network-policy",
    "k8s-persistent-volume",
    "k8s-persistent-volume-claim",
    "k8s-storage-class",
    "k8s-configmap",
    "k8s-secret",
    "k8s-service-account",
    "k8s-role",
    "k8s-cluster-role",
    "k8s-role-binding",
    "k8s-cluster-role-binding",
    "k8s-resource-quota",
    "k8s-limit-range",
    "k8s-pod-disruption-budget",
    "k8s-horizontal-pod-autoscaler",
    "k8s-event",
  ],
  storageResources: ["storage"],
  physicalDisks: ["physical_disk"],
  networkResources: ["network", "network-share", "network-endpoint"],
  pbs: ["pbs"],
  pmg: ["pmg"],
  ceph: ["ceph"],
};
const groupedCounts = (source, groups) =>
  Object.entries(groups).flatMap(([label, keys]) => {
    const returned = keys.filter((key) => Object.hasOwn(source ?? {}, key)).map((key) => count(source[key]));
    if (!returned.length || returned.some((value) => value === null)) return [];
    return [
      valueOf(
        label,
        returned.reduce((sum, n) => sum + n, 0),
      ),
    ];
  });
const fieldsFrom = (source, keys) => keys.map((key) => valueOf(key, count(source?.[key])));
const pulse = {
  async read(widget) {
    const fields = selected(widget);
    const headers = { "X-API-Token": widget.key };
    const get = (path) => json(widget, path, { headers });
    const output = [];
    if (["pulseTypes", "pulseStates", "pulseSources"].some((key) => fields.has(key))) {
      // Current Pulse provides server-calculated aggregate counts; old v1 may
      // expose the same counts under stats. Never infer an account total from a page.
      const stats = (async () => {
        try {
          const result = await get("/api/resources/stats");
          if (!result?.byType && !result?.byStatus && !result?.bySource) throw new ReaderError("denied");
          return result;
        } catch (error) {
          if (!["missing", "denied"].includes(error.reason) || Number(widget.version ?? 1) !== 1) throw error;
          const legacy = await get("/api/resources");
          if (!legacy?.stats || typeof legacy.stats !== "object") throw new ReaderError("denied");
          return legacy.stats;
        }
      })();
      if (fields.has("pulseTypes"))
        output.push(
          section("pulseTypes", async () => {
            const result = await stats;
            if (!result.byType || typeof result.byType !== "object") throw new ReaderError("denied");
            return rows([valueOf("total", count(result.total)), ...groupedCounts(result.byType, pulseTypeGroups)]);
          }),
        );
      if (fields.has("pulseStates"))
        output.push(
          section("pulseStates", async () => {
            const result = await stats;
            if (!result.byStatus || typeof result.byStatus !== "object") throw new ReaderError("denied");
            return rows(
              fieldsFrom(result.byStatus, ["online", "offline", "warning", "unknown", "running", "stopped", "paused"]),
            );
          }),
        );
      if (fields.has("pulseSources"))
        output.push(
          section("pulseSources", async () => {
            const result = await stats;
            if (!result.bySource || typeof result.bySource !== "object") throw new ReaderError("denied");
            return rows(
              fieldsFrom(result.bySource, [
                "proxmox",
                "agent",
                "docker",
                "pbs",
                "pmg",
                "kubernetes",
                "truenas",
                "vmware",
                "availability",
              ]),
            );
          }),
        );
    }
    if (fields.has("pulseHealth"))
      output.push(
        section("pulseHealth", async () => {
          const result = await get("/api/state/summary");
          if (!result?.verdicts || typeof result.verdicts !== "object") throw new ReaderError("denied");
          return rows([
            valueOf("activeAlerts", count(result.activeAlerts)),
            ...fieldsFrom(result.verdicts, ["ok", "attention", "critical", "stale", "off", "unknown"]),
          ]);
        }),
      );
    return { sections: await Promise.all(output) };
  },
};

async function homebridgeGet(widget, path) {
  if (!widget.username || !widget.password) throw new ReaderError("key");
  const key = `homebridge-session:${mark(JSON.stringify([widget.username, widget.password]))}`;
  const token = () =>
    keep(widget, key, 5 * MINUTE, async () => {
      const data = await json(widget, "/api/auth/login", {
        body: { username: widget.username, password: widget.password },
      });
      if (typeof data.access_token !== "string" || !data.access_token || data.access_token.length > 8192)
        throw new ReaderError("key");
      return data.access_token;
    });
  const get = async () => json(widget, path, { headers: { Authorization: `Bearer ${await token()}` } });
  try {
    return await get();
  } catch (error) {
    if (error.reason !== "key") throw error;
    drop(widget, key);
    return get();
  }
}
const homebridge = {
  async read(widget) {
    const fields = selected(widget);
    if (!fields.size) return { sections: [] };
    const output = [];
    if (fields.has("bridgeStatus"))
      output.push(
        section("bridgeStatus", async () => {
          const [status, version] = await Promise.allSettled([
            homebridgeGet(widget, "/api/status/homebridge"),
            homebridgeGet(widget, "/api/status/homebridge-version"),
          ]);
          const state = status.status === "fulfilled" ? status.value.status : null;
          const pending = version.status === "fulfilled" ? version.value.updateAvailable : null;
          const measures = [];
          if (["up", "pending", "down"].includes(state)) measures.push(valueOf(state, 1));
          if (typeof pending === "boolean") measures.push(valueOf("bridgeUpdate", Number(pending)));
          if (!measures.length) throw new ReaderError("denied");
          return rows(measures);
        }),
      );
    if (fields.has("pluginCounts"))
      output.push(
        section("pluginCounts", async () => {
          const plugins = list(await homebridgeGet(widget, "/api/plugins"));
          const checked = plugins.filter((plugin) => typeof plugin.updateAvailable === "boolean");
          const pending = checked.filter((plugin) => plugin.updateAvailable === true).length;
          return rows([
            valueOf("plugins", plugins.length),
            ...(checked.length === plugins.length
              ? [valueOf("updates", pending)]
              : checked.length
                ? [valueOf("updatesKnown", pending), valueOf("updatesChecked", checked.length)]
                : []),
          ]);
        }),
      );
    if (fields.has("childCounts") || fields.has("pairingCounts")) {
      // The upstream IPC handler can return [] if the bridge is not running.
      // Require the documented main bridge status first.
      const children = (async () => {
        const status = await homebridgeGet(widget, "/api/status/homebridge");
        if (status.status !== "up") throw new ReaderError("down");
        return list(await homebridgeGet(widget, "/api/status/homebridge/child-bridges"));
      })();
      if (fields.has("childCounts"))
        output.push(
          section("childCounts", async () => {
            const result = await children;
            const states = ["ok", "pending", "down"];
            return rows([
              valueOf("total", result.length),
              ...states.map((state) => valueOf(state, result.filter((child) => child.status === state).length)),
              valueOf("unknown", result.filter((child) => !states.includes(child.status)).length),
            ]);
          }),
        );
      if (fields.has("pairingCounts"))
        output.push(
          section("pairingCounts", async () => {
            const result = await children;
            return rows([
              valueOf("paired", result.filter((child) => child.paired === true).length),
              valueOf("unpaired", result.filter((child) => child.paired === false).length),
              valueOf("unknown", result.filter((child) => typeof child.paired !== "boolean").length),
            ]);
          }),
        );
    }
    return { sections: await Promise.all(output) };
  },
};

const gotify = {
  async read(widget) {
    const fields = selected(widget);
    const output = [];
    for (const [field, endpoint] of [
      ["applications", "application"],
      ["clients", "client"],
    ]) {
      if (fields.has(field))
        output.push(section(field, async () => rows([valueOf(field, (await readGotify(widget, endpoint)).count)])));
    }
    if (["messagePage", "priorities", "messageActivity"].some((key) => fields.has(key))) {
      const page = readGotify(widget, "message");
      if (fields.has("messagePage"))
        output.push(
          section("messagePage", async () => {
            const data = await page;
            return rows([
              valueOf("messages", data.count),
              valueOf("morePages", typeof data.more === "boolean" ? (data.more ? "yes" : "no") : null, "label"),
            ]);
          }),
        );
      if (fields.has("priorities"))
        output.push(
          section("priorities", async () => {
            const data = await page;
            return data.priorities
              .slice(0, opsLimit(widget))
              .map(({ priority, count: amount }) =>
                row(`priority-${priority}`, "priority", [valueOf("priority", priority), valueOf("messages", amount)]),
              );
          }),
        );
      if (fields.has("messageActivity"))
        output.push(
          section("messageActivity", async () => {
            const data = await page;
            return rows([
              valueOf("messages24h", data.last24),
              valueOf("messages7d", data.last7),
              valueOf("contributingApps", data.apps),
            ]);
          }),
        );
    }
    return { sections: await Promise.all(output) };
  },
};

const glances = {
  async read(widget) {
    const fields = selected(widget);
    const version = Number(widget.version ?? 3);
    if (![3, 4, 5].includes(version)) return { sections: [{ id: "counts", error: true }] };
    const headers =
      widget.username && widget.password
        ? { Authorization: `Basic ${Buffer.from(`${widget.username}:${widget.password}`).toString("base64")}` }
        : {};
    const get = async (plugin) => {
      const response = await json(widget, `/api/${version}/${plugin}`, { headers });
      return version === 5 && response && Object.hasOwn(response, "data") ? response.data : response;
    };
    const output = [];
    const primary = String(widget.metric ?? "");
    if (fields.has("cpuBreakdown"))
      output.push(
        section("cpuBreakdown", async () => {
          const data = await get("cpu");
          return rows([
            valueOf("cpuUser", number(data?.user), "percent"),
            valueOf("cpuSystem", number(data?.system), "percent"),
            valueOf("cpuIowait", number(data?.iowait), "percent"),
            valueOf("cpuSteal", number(data?.steal), "percent"),
          ]);
        }),
      );
    if (fields.has("memoryDetails"))
      output.push(
        section("memoryDetails", async () => {
          const data = await get("mem");
          return rows([
            ...(primary === "memory"
              ? []
              : [
                  valueOf("total", number(data?.total), "bytes"),
                  valueOf("availableMemory", number(data?.available), "bytes"),
                ]),
            valueOf("free", number(data?.free), "bytes"),
            valueOf("cached", number(data?.cached), "bytes"),
            valueOf("buffers", number(data?.buffers), "bytes"),
            ...(primary === "memory" || primary === "info"
              ? []
              : [valueOf("used", number(data?.used), "bytes"), valueOf("usage", number(data?.percent), "percent")]),
          ]);
        }),
      );
    if (fields.has("filesystem"))
      output.push(
        section("filesystem", async () =>
          list(await get("fs"))
            .filter((entry) => `fs:${entry.mnt_point}` !== primary)
            .slice(0, opsLimit(widget))
            .map((entry, index) =>
              row(index, "filesystemItem", [
                valueOf("total", number(entry.size), "bytes"),
                valueOf("used", number(entry.used), "bytes"),
                valueOf("free", number(entry.free), "bytes"),
                valueOf("usage", number(entry.percent), "percent"),
              ]),
            ),
        ),
      );
    if (fields.has("networkDetails"))
      output.push(
        section("networkDetails", async () => {
          const rate = (entry, key) => {
            const value = number(entry[key]);
            if (value === null) return null;
            if (version === 5) return value;
            const interval = number(entry.time_since_update);
            return interval > 0 ? number(value / interval) : null;
          };
          return list(await get("network"))
            .filter((entry) => `network:${entry.interface_name}` !== primary)
            .slice(0, opsLimit(widget))
            .map((entry, index) =>
              row(index, "interface", [
                valueOf("rx", rate(entry, version === 3 ? "rx" : "bytes_recv"), "byterate"),
                valueOf("tx", rate(entry, version === 3 ? "tx" : "bytes_sent"), "byterate"),
              ]),
            );
        }),
      );
    if (fields.has("gpu"))
      output.push(
        section("gpu", async () =>
          list(await get("gpu"))
            .filter((entry) => `gpu:${entry.gpu_id}` !== primary)
            .slice(0, opsLimit(widget))
            .map((entry, index) =>
              row(index, "gpu", [
                valueOf("usage", number(entry.proc), "percent"),
                valueOf("memory", number(entry.mem), "percent"),
                valueOf(
                  "temperature",
                  typeof entry.temperature === "number" && Number.isFinite(entry.temperature)
                    ? entry.temperature
                    : null,
                  "celsius",
                ),
              ]),
            ),
        ),
      );
    return { sections: await Promise.all(output) };
  },
};

export const finalOpsReaders = { pulse, homebridge, gotify, glances };
