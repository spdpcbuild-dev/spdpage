import { drop, json, keep } from "./ask";
import { finalOpsReaders } from "./final-ops-reader";
import { opsLimit, opsSelection } from "./ops-settings";
import { telemetryReaders } from "./telemetry-reader";

import { askLocal, baseOf, jsonOf } from "spdpage/gaming/local";
import { mark, MINUTE, ReaderError } from "spdpage/gaming/reader";

const number = (value) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);
const numericString = (value) =>
  typeof value === "string" && /^\d+(?:\.\d+)?$/.test(value) ? number(Number(value)) : number(value);
const safeName = (value) =>
  typeof value === "string" && value.trim() && !/[:/][:/]|@|[\x00-\x1f]/.test(value) ? value.slice(0, 120) : undefined;
const enumValue = (value, allowed) => (allowed.includes(value) ? value : "unknown");
const list = (value) => {
  if (!Array.isArray(value)) throw new ReaderError("denied");
  return value;
};
const basic = ({ username, password }) =>
  username && password ? { Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}` } : {};
const bearer = (widget) => (widget.key ? { Authorization: `Bearer ${widget.key}` } : basic(widget));
const date = (value) => {
  const ms = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isFinite(ms) && ms > 0 ? ms : null;
};
const epoch = (value) => (number(value) !== null && value > 0 && value <= 8640000000000 ? value * 1000 : null);
const valueOf = (label, value, unit = "number") => ({ label, value, unit });
const values = (...items) => items.filter((item) => item.value !== null && item.value !== undefined);
const metrics = (source, keys) => values(...keys.map((key) => valueOf(key, number(source?.[key]))));
const selected = (widget) => new Set(opsSelection(widget.type, widget.opsDetails));
const section = async (id, work) => {
  try {
    return { id, rows: await work() };
  } catch {
    return { id, error: true };
  }
};
const item = (index, kind, name, fields, status, samples) => ({
  id: index,
  kind,
  ...(name ? { name } : {}),
  fields,
  ...(status ? { status } : {}),
  ...(samples?.length ? { samples } : {}),
});

const grafana = {
  async read(widget) {
    const fields = selected(widget);
    const get = (path) => json(widget, path, { headers: basic(widget) });
    const output = [];
    if (fields.has("counts"))
      output.push(
        section("counts", async () => {
          const stats = await get("/api/admin/stats");
          return metrics(stats, ["dashboards", "datasources", "alerts", "orgs", "users"]).map((field) =>
            item(field.label, field.label, undefined, [field]),
          );
        }),
      );
    if (fields.has("alertStates") || fields.has("alertList")) {
      const alertList = async () => {
        if (Number(widget.version ?? 1) === 2) {
          const endpoint = widget.alerts === "alertmanager" ? "alertmanager" : "grafana";
          return list(await get(`/api/alertmanager/${endpoint}/api/v2/alerts`));
        }
        let legacy;
        try {
          legacy = list(await get("/api/alerts"));
          if (legacy.length) return legacy;
        } catch {
          /* same fallback as existing compact widget */
        }
        try {
          return list(await get("/api/alertmanager/grafana/api/v2/alerts"));
        } catch (error) {
          if (legacy) return legacy;
          throw error;
        }
      };
      const alerts = alertList().then((items) =>
        items.map((alert) => ({
          state: enumValue(alert.status?.state ?? alert.state, [
            "active",
            "suppressed",
            "unprocessed",
            "alerting",
            "ok",
            "pending",
            "no_data",
            "paused",
          ]),
          name: fields.has("names") ? safeName(alert.labels?.alertname ?? alert.name) : undefined,
          started: fields.has("dates") ? date(alert.startsAt) : null,
          ended: fields.has("dates") ? date(alert.endsAt) : null,
        })),
      );
      if (fields.has("alertStates"))
        output.push(
          section("alertStates", async () => {
            const counts = {};
            (await alerts).forEach(({ state }) => {
              counts[state] = (counts[state] ?? 0) + 1;
            });
            return Object.entries(counts).map(([state, count]) =>
              item(state, state, undefined, [valueOf(state, count)]),
            );
          }),
        );
      if (fields.has("alertList"))
        output.push(
          section("alertList", async () =>
            (await alerts)
              .slice(0, opsLimit(widget))
              .map((alert, index) =>
                item(
                  index,
                  "alert",
                  alert.name,
                  values(valueOf("started", alert.started, "date"), valueOf("ended", alert.ended, "date")),
                  fields.has("status") ? alert.state : undefined,
                ),
              ),
          ),
        );
    }
    return { sections: await Promise.all(output) };
  },
};

async function dockhandStats(widget) {
  const path = "/api/dashboard/stats";
  const get = (headers) => json(widget, path, { headers });
  if (widget.key) return get(bearer(widget));
  try {
    return await get({});
  } catch (error) {
    if (error.reason !== "key" || !widget.username || !widget.password) throw error;
  }
  // Existing widget permits local auth. Session stays server-side, keyed by credentials;
  // no MFA bypass and no raw session token in the response.
  const key = `dockhand-session:${mark(JSON.stringify([widget.username, widget.password]))}`;
  const cookie = await keep(widget, key, 20 * MINUTE, async () => {
    const answer = await askLocal(`${baseOf(widget.url)}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: widget.username, password: widget.password }),
    });
    const result = jsonOf(answer);
    if (result.requiresMfa) throw new ReaderError("key");
    const session = (answer.headers["set-cookie"] ?? [])
      .map((entry) => entry.split(";")[0])
      .find((entry) => /^dockhand_session=[^\s;]+$/.test(entry));
    if (!session) throw new ReaderError("key");
    return session;
  });
  try {
    return await get({ Cookie: cookie });
  } catch (error) {
    if (error.reason === "key") drop(widget, key);
    throw error;
  }
}

const dockhand = {
  async read(widget) {
    const fields = selected(widget);
    if (!fields.size) return { sections: [] };
    return {
      sections: [
        await section("environments", async () =>
          list(await dockhandStats(widget))
            .filter(
              (entry) =>
                !widget.environment ||
                String(entry.id) === String(widget.environment) ||
                String(entry.name).toLowerCase() === String(widget.environment).toLowerCase(),
            )
            .slice(0, opsLimit(widget))
            .map((env, index) => {
              const readings = [];
              // Dockhand initializes unavailable properties to zero even while failing to connect.
              // Never present its placeholder as a measured value.
              if (env.online === true) {
                if (fields.has("containers"))
                  readings.push(
                    ...metrics(env.containers, ["total", "running", "stopped", "paused", "restarting", "unhealthy"]),
                  );
                if (fields.has("updates")) readings.push(valueOf("updates", number(env.containers?.pendingUpdates)));
                if (fields.has("cpu")) readings.push(valueOf("cpu", number(env.metrics?.cpuPercent), "percent"));
                if (fields.has("memory"))
                  readings.push(valueOf("memory", number(env.metrics?.memoryPercent), "percent"));
                for (const key of ["images", "volumes", "networks"])
                  if (fields.has(key)) readings.push(valueOf(key, number(env[key]?.total)));
                if (fields.has("stacks")) readings.push(valueOf("stacks", number(env.stacks?.total)));
                if (fields.has("storage"))
                  readings.push(
                    valueOf("images", number(env.images?.totalSize), "bytes"),
                    valueOf("volumes", number(env.volumes?.totalSize), "bytes"),
                    valueOf("containers", number(env.containersSize), "bytes"),
                  );
                if (fields.has("events")) readings.push(valueOf("today", number(env.events?.today)));
              }
              return item(
                index,
                "environment",
                fields.has("names") ? safeName(env.name) : undefined,
                values(...readings),
                fields.has("status")
                  ? env.online === true
                    ? "up"
                    : env.online === false
                      ? "down"
                      : "unknown"
                  : undefined,
              );
            }),
        ),
      ],
    };
  },
};

const komodo = {
  async read(widget) {
    const selectedFields = selected(widget);
    const get = (type, params) =>
      json(widget, "/read", {
        headers: { "X-API-Key": widget.key, "X-API-Secret": widget.secret },
        body: { type, params },
      });
    const definitions = {
      servers: ["GetServersSummary", ["total", "healthy", "warning", "unhealthy", "disabled"]],
      stacks: ["GetStacksSummary", ["total", "running", "stopped", "down", "unhealthy", "unknown"]],
      containers: ["GetDockerContainersSummary", ["total", "running", "stopped", "unhealthy", "unknown"]],
    };
    const sections = Object.entries(definitions)
      .filter(([id]) => selectedFields.has(id))
      .map(([id, [type, keys]]) =>
        section(id, async () => {
          const stats = await get(type, {});
          const readings = metrics(stats, selectedFields.has("stateCounts") ? keys : ["total"]);
          return readings.map((field) => item(field.label, field.label, undefined, [field]));
        }),
      );
    const resourceLists = {
      serverList: ["ListServers", "server"],
      stackList: ["ListStacks", "stack"],
      containerList: ["ListAllContainers", "container"],
    };
    Object.entries(resourceLists)
      .filter(([id]) => selectedFields.has(id))
      .forEach(([id, [type, kind]]) => {
        sections.push(
          section(id, async () =>
            list(await get(type, { page: 0, limit: opsLimit(widget) }))
              .slice(0, opsLimit(widget))
              .map((resource, index) => {
                const state = String(resource.info?.state ?? resource.state ?? "").toLowerCase();
                const status =
                  kind === "server"
                    ? ({ ok: "healthy", notok: "down", disabled: "disabled" }[state] ?? "unknown")
                    : enumValue(state, [
                        "running",
                        "stopped",
                        "paused",
                        "restarting",
                        "down",
                        "unhealthy",
                        "deploying",
                        "created",
                        "dead",
                        "removing",
                        "exited",
                      ]);
                return item(index, kind, selectedFields.has("names") ? safeName(resource.name) : undefined, [], status);
              }),
          ),
        );
      });
    return { sections: await Promise.all(sections) };
  },
};

const whatsupdocker = {
  async read(widget) {
    const fields = selected(widget);
    if (!fields.size) return { sections: [] };
    return {
      sections: [
        await section("containers", async () =>
          list(await json(widget, "/api/containers", { headers: bearer(widget) }))
            .slice()
            .sort(
              (a, b) => Number(Boolean(b.updateAvailable || b.error)) - Number(Boolean(a.updateAvailable || a.error)),
            )
            .slice(0, opsLimit(widget))
            .map((container, index) => {
              const status = container.error
                ? "error"
                : container.updateAvailable === true
                  ? "available"
                  : container.updateAvailable === false && container.result
                    ? "notReported"
                    : "unknown";
              return item(
                index,
                "container",
                fields.has("names") ? safeName(container.displayName || container.name) : undefined,
                values(
                  fields.has("status")
                    ? valueOf(
                        "status",
                        enumValue(container.status, ["running", "stopped", "paused", "restarting"]),
                        "label",
                      )
                    : {},
                  fields.has("versions")
                    ? valueOf("current", safeName(container.image?.version ?? container.image?.tag?.value), "text")
                    : {},
                  fields.has("versions")
                    ? valueOf("candidate", safeName(container.result?.version ?? container.result?.tag), "text")
                    : {},
                  fields.has("updateKind") && container.updateKind?.kind
                    ? valueOf("updateKind", enumValue(container.updateKind.kind, ["tag", "digest"]), "label")
                    : {},
                  fields.has("dates") ? valueOf("detected", date(container.result?.detectedAt), "date") : {},
                  fields.has("snoozed") && container.isSnoozed === true ? valueOf("snoozed", "paused", "label") : {},
                ),
                fields.has("updates") ? status : undefined,
              );
            }),
        ),
      ],
    };
  },
};

const monitorState = (status) => ({ 0: "paused", 1: "pending", 2: "up", 8: "warning", 9: "down" })[status] ?? "unknown";
const logState = (type) => ({ 1: "down", 2: "up", 98: "started", 99: "paused" })[type] ?? "unknown";
const monitorType = (type) => ({ 1: "http", 2: "keyword", 3: "ping", 4: "port", 5: "heartbeat" })[type];
const uptimerobot = {
  async read(widget) {
    const fields = selected(widget);
    if (!fields.size) return { sections: [] };
    // POST is the provider's legacy read-only getMonitors operation. Only exact
    // fixed parameters are accepted; no search, auth or request details are requested.
    const options = {
      api_key: widget.key,
      format: "json",
      limit: "50",
      ...(fields.has("logs") ? { logs: "1", logs_limit: "10" } : {}),
      ...(fields.has("uptime") ? { custom_uptime_ratios: "1-7-30" } : {}),
      ...(fields.has("response") ? { response_times: "1", response_times_limit: "20" } : {}),
    };
    return {
      sections: [
        await section("monitors", async () => {
          const { data: response, at } = await keep(
            widget,
            `ops-uptimerobot:${JSON.stringify(Object.keys(options))}`,
            MINUTE,
            async () => {
              const address = new URL(`${baseOf(widget.url)}/v2/getMonitors`);
              if (address.protocol !== "https:" || address.username || address.password)
                throw new ReaderError("address");
              let answer;
              try {
                answer = await fetch(address, {
                  method: "POST",
                  headers: { "Content-Type": "application/x-www-form-urlencoded" },
                  body: new URLSearchParams(options).toString(),
                  redirect: "error",
                  signal: AbortSignal.timeout(12000),
                });
              } catch {
                throw new ReaderError("down");
              }
              if (answer.status === 429) throw new ReaderError("limit");
              if (!answer.ok) throw new ReaderError("denied");
              try {
                return { data: await answer.json(), at: Date.now() };
              } catch {
                throw new ReaderError("denied");
              }
            },
          );
          if (response.stat !== "ok") throw new ReaderError("denied");
          const monitors = list(response.monitors);
          const rows = monitors.slice(0, opsLimit(widget)).map((monitor, index) => {
            const ratios =
              typeof monitor.custom_uptime_ratios === "string"
                ? monitor.custom_uptime_ratios.split("-")
                : [monitor.custom_uptime_ratios];
            const readings = values(
              fields.has("type") ? valueOf("type", monitorType(monitor.type), "label") : {},
              fields.has("interval") ? valueOf("interval", number(monitor.interval), "duration") : {},
              ...(fields.has("uptime")
                ? [1, 7, 30].map((days, i) => valueOf(`uptime${days}`, numericString(ratios[i]), "percent"))
                : []),
            );
            const logs =
              fields.has("logs") && Array.isArray(monitor.logs)
                ? monitor.logs
                    .filter((log) => epoch(log.datetime) !== null)
                    .slice()
                    .sort((a, b) => b.datetime - a.datetime)
                    .slice(0, 3)
                    .map((log) => ({
                      at: epoch(log.datetime),
                      state: logState(log.type),
                      duration: number(log.duration),
                    }))
                : [];
            const samples =
              fields.has("response") && Array.isArray(monitor.response_times)
                ? monitor.response_times
                    .map((sample) => ({ at: epoch(sample.datetime), value: numericString(sample.value) }))
                    .filter(({ at, value }) => at !== null && value !== null)
                    .sort((a, b) => a.at - b.at)
                    .slice(-20)
                : [];
            return {
              ...item(
                index,
                "monitor",
                fields.has("names") ? safeName(monitor.friendly_name) : undefined,
                readings,
                fields.has("status") ? monitorState(monitor.status) : undefined,
                samples,
              ),
              logs,
            };
          });
          // Only first-page values are claimed: never present a partial total as account-wide.
          return [
            item("coverage", "loaded", undefined, [
              valueOf("loaded", monitors.length),
              valueOf("checked", at, "date"),
              ...values(valueOf("total", number(response.pagination?.total))),
            ]),
            ...rows,
          ];
        }),
      ],
    };
  },
};

export const opsReaders = {
  ...finalOpsReaders,
  ...telemetryReaders,
  grafana,
  dockhand,
  komodo,
  whatsupdocker,
  uptimerobot,
};
