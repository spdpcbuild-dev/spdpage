import { drop, json, keep } from "./ask";
import { opsLimit, opsSelection } from "./ops-settings";

import { askLocal, baseOf } from "spdpage/gaming/local";
import { mark, MINUTE, ReaderError } from "spdpage/gaming/reader";
import { readApcStatus } from "widgets/apcups/status";

const finite = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);
const number = (value) => (finite(value) !== null && value >= 0 ? value : null);
const scaled = (value, factor) => (number(value) === null ? null : number(value * factor));
const fraction = (value) => (number(value) !== null && value <= 1 ? value * 100 : null);
const size = (value) => scaled(value, 1024 ** 2);
const safeName = (value) =>
  typeof value === "string" && value.trim() && !/[:/][:/]|@|[\x00-\x1f]/.test(value) ? value.slice(0, 120) : undefined;
const list = (value) => {
  if (!Array.isArray(value)) throw new ReaderError("denied");
  return value;
};
const valuesOf = (value) => (value && typeof value === "object" && !Array.isArray(value) ? Object.values(value) : []);
const read = (widget, path, headers) => json(widget, path, { headers });
const valueOf = (label, value, unit = "number") => ({ label, value, unit });
const values = (...items) => items.flat().filter((field) => field && field.value !== null && field.value !== undefined);
const row = (id, kind, fields, status, name) => ({
  id,
  kind,
  fields: values(fields),
  ...(status ? { status } : {}),
  ...(name ? { name } : {}),
});
const selected = (widget) => new Set(opsSelection(widget.type, widget.opsDetails));
const when = (fields, field, value, unit = "number") => (fields.has(field) ? valueOf(field, value, unit) : undefined);
const section = async (id, work) => {
  try {
    return { id, rows: await work() };
  } catch {
    return { id, error: true };
  }
};
const date = (value) => {
  const ms = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isFinite(ms) && ms > 0 ? ms : null;
};
const percentText = (value) => {
  if (typeof value === "string" && /^\d+(?:\.\d+)?%$/.test(value)) return number(Number(value.slice(0, -1)));
  return number(value);
};
function apcNumber(value, unit, factor = 1, allowNegative = false) {
  const match = typeof value === "string" && value.match(/^(-?\d+(?:\.\d+)?)\s+(.+)$/);
  return match && unit.test(match[2]) ? (allowNegative ? finite : number)(Number(match[1]) * factor) : null;
}
const apcups = {
  async read(widget) {
    const fields = selected(widget);
    if (!fields.size) return { sections: [] };
    return {
      sections: [
        await section("ups", async () => {
          const data = await readApcStatus(widget.url);
          const reported = String(data.STATUS ?? "").split(/\s+/);
          const status = reported.includes("ONBATT")
            ? "onBattery"
            : reported.some((value) => ["LOWBATT", "REPLACEBATT", "COMMLOST"].includes(value))
              ? "warning"
              : reported.includes("ONLINE")
                ? "online"
                : "unknown";
          const items = values(
            when(fields, "battery", apcNumber(data.BCHARGE, /^Percent$/i), "percent"),
            when(fields, "load", apcNumber(data.LOADPCT, /^Percent(?: Load Capacity)?$/i), "percent"),
            when(fields, "runtime", apcNumber(data.TIMELEFT, /^Minutes?$/i, 60), "duration"),
            when(fields, "inputVoltage", apcNumber(data.LINEV, /^Volts?$/i), "volts"),
            when(fields, "outputVoltage", apcNumber(data.OUTPUTV, /^Volts?$/i), "volts"),
            when(fields, "batteryVoltage", apcNumber(data.BATTV, /^Volts?$/i), "volts"),
            when(fields, "frequency", apcNumber(data.LINEFREQ, /^(?:Hertz|Hz)$/i), "hertz"),
            when(fields, "temperature", apcNumber(data.ITEMP, /^C(?:elsius)?$/i, 1, true), "celsius"),
            when(fields, "nominalPower", apcNumber(data.NOMPOWER, /^Watts?$/i), "watts"),
            when(fields, "batteryTime", apcNumber(data.TONBATT, /^Seconds?$/i), "duration"),
          );
          return [row("ups", "ups", items, fields.has("status") ? status : undefined)];
        }),
      ],
    };
  },
};

const pterodactyl = {
  async read(widget) {
    const fields = selected(widget);
    if (!fields.size) return { sections: [] };
    return {
      sections: [
        await section("nodes", async () => {
          const response = await read(widget, "/api/application/nodes?include=servers", {
            Authorization: `Bearer ${widget.key}`,
          });
          return list(response.data)
            .slice(0, opsLimit(widget))
            .map((node, index) => {
              const attrs = node.attributes ?? {};
              const over = (key) =>
                attrs[key] === -1
                  ? valueOf(
                      key === "memory_overallocate" ? "memoryOverallocate" : "diskOverallocate",
                      "unlimited",
                      "label",
                    )
                  : valueOf(
                      key === "memory_overallocate" ? "memoryOverallocate" : "diskOverallocate",
                      number(attrs[key]),
                      "percent",
                    );
              return row(
                index,
                "node",
                values(
                  fields.has("servers") && Array.isArray(attrs.relationships?.servers?.data)
                    ? valueOf("servers", attrs.relationships.servers.data.length)
                    : undefined,
                  when(fields, "memoryAllocation", size(attrs.allocated_resources?.memory), "bytes"),
                  fields.has("memoryAllocation") ? valueOf("memoryCapacity", size(attrs.memory), "bytes") : undefined,
                  when(fields, "diskAllocation", size(attrs.allocated_resources?.disk), "bytes"),
                  fields.has("diskAllocation") ? valueOf("diskCapacity", size(attrs.disk), "bytes") : undefined,
                  fields.has("overallocation") ? [over("memory_overallocate"), over("disk_overallocate")] : [],
                ),
                fields.has("status") && typeof attrs.maintenance_mode === "boolean"
                  ? attrs.maintenance_mode
                    ? "maintenance"
                    : "configured"
                  : undefined,
                fields.has("names") ? safeName(attrs.name) : undefined,
              );
            });
        }),
      ],
    };
  },
};

async function frigateStats(widget) {
  const get = (headers) => read(widget, "/api/stats", headers);
  try {
    return await get({});
  } catch (error) {
    if (error.reason !== "key" || !widget.username || !widget.password) throw error;
  }
  const key = `frigate-session:${mark(JSON.stringify([widget.username, widget.password]))}`;
  const cookie = await keep(widget, key, 10 * MINUTE, async () => {
    const response = await askLocal(`${baseOf(widget.url)}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user: widget.username, password: widget.password }),
    });
    if (response.status !== 200) throw new ReaderError("key");
    const session = (response.headers["set-cookie"] ?? [])
      .map((entry) => entry.split(";")[0])
      .find((entry) => /^frigate_token=[^\s;]+$/.test(entry));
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
const frigate = {
  async read(widget) {
    const fields = selected(widget);
    if (!fields.size) return { sections: [] };
    let data;
    try {
      data = await frigateStats(widget);
    } catch {
      return { sections: [{ id: "counts", error: true }] };
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) return { sections: [{ id: "counts", error: true }] };
    const sections = [];
    const stats = values(
      when(fields, "detectionRate", number(data.detection_fps), "fps"),
      fields.has("serviceUptime") ? valueOf("serviceUptime", number(data.service?.uptime), "duration") : undefined,
      when(fields, "version", safeName(data.service?.version), "text"),
    );
    if (stats.length)
      sections.push({ id: "counts", rows: stats.map((field) => row(field.label, field.label, [field])) });
    if (fields.has("detectors"))
      sections.push({
        id: "detectors",
        rows: valuesOf(data.detectors)
          .slice(0, opsLimit(widget))
          .map((entry, index) =>
            row(
              index,
              "detector",
              values(
                valueOf("inference", number(entry.inference_speed), "milliseconds"),
                valueOf("temperature", finite(entry.temperature), "celsius"),
                valueOf("cpu", percentText(entry.cpu), "percent"),
                valueOf("memory", percentText(entry.mem), "percent"),
              ),
            ),
          ),
      });
    if (fields.has("storage"))
      sections.push({
        id: "storage",
        rows: valuesOf(data.service?.storage)
          .filter((entry) => number(entry.total) !== null)
          .slice(0, opsLimit(widget))
          .map((entry, index) =>
            row(
              index,
              "storageDevice",
              values(
                valueOf("total", size(entry.total), "bytes"),
                valueOf("used", size(entry.used), "bytes"),
                valueOf("free", size(entry.free), "bytes"),
              ),
            ),
          ),
      });
    if (fields.has("gpu"))
      sections.push({
        id: "gpu",
        rows: valuesOf(data.gpu_usages)
          .slice(0, opsLimit(widget))
          .map((entry, index) =>
            row(
              index,
              "gpu",
              values(
                valueOf("gpu", percentText(entry.gpu), "percent"),
                valueOf("memory", percentText(entry.mem), "percent"),
              ),
            ),
          ),
      });
    return { sections };
  },
};

const moonraker = {
  async read(widget) {
    const fields = selected(widget);
    if (!fields.size) return { sections: [] };
    return {
      sections: [
        await section("printer", async () => {
          const objects = new URLSearchParams({
            webhooks: "state",
            print_stats: "state,total_duration,print_duration,filament_used,info",
            display_status: "progress",
            extruder: "temperature,target",
            heater_bed: "temperature,target",
            fan: "speed",
          });
          const result = await read(
            widget,
            `/printer/objects/query?${objects}`,
            widget.key ? { "X-API-Key": widget.key } : {},
          );
          const data = result.result?.status;
          if (!data || !Object.keys(data).length) throw new ReaderError("denied");
          const stats = data.print_stats ?? {};
          const state = ["shutdown", "error"].includes(data.webhooks?.state) ? data.webhooks.state : stats.state;
          const status = ["standby", "printing", "paused", "complete", "cancelled", "error", "shutdown"].includes(state)
            ? state
            : "unknown";
          const rows = [
            row(
              "printer",
              "printer",
              values(
                when(
                  fields,
                  "progress",
                  state === "standby" ? null : fraction(data.display_status?.progress),
                  "percent",
                ),
                fields.has("layers") && state !== "standby"
                  ? [
                      valueOf("currentLayer", number(stats.info?.current_layer)),
                      valueOf("totalLayer", number(stats.info?.total_layer)),
                    ]
                  : [],
                when(fields, "printTime", number(stats.print_duration), "duration"),
                fields.has("printTime") ? valueOf("totalTime", number(stats.total_duration), "duration") : undefined,
                when(fields, "filamentUsed", scaled(stats.filament_used, 0.001), "meters"),
                when(fields, "fan", fraction(data.fan?.speed), "percent"),
              ),
              fields.has("status") ? status : undefined,
            ),
          ];
          for (const [object, label] of [
            ["extruder", "nozzle"],
            ["heater_bed", "bed"],
          ])
            if (fields.has(label) && data[object]) {
              rows.push(
                row(
                  label,
                  label,
                  values(
                    valueOf("temperature", finite(data[object].temperature), "celsius"),
                    valueOf("target", finite(data[object].target), "celsius"),
                  ),
                ),
              );
            }
          return rows;
        }),
      ],
    };
  },
};

const solarMetric = (source, key, expected, unit, label, factor = 1) => {
  const reading = source?.[key];
  return valueOf(
    label,
    reading?.u === expected && finite(reading.v) !== null ? finite(reading.v * factor) : null,
    unit,
  );
};
const opendtu = {
  async read(widget) {
    const fields = selected(widget);
    if (!fields.size) return { sections: [] };
    let response;
    try {
      response = await read(
        widget,
        "/api/livedata/status",
        widget.username && widget.password
          ? { Authorization: `Basic ${Buffer.from(`${widget.username}:${widget.password}`).toString("base64")}` }
          : {},
      );
      list(response.inverters);
    } catch {
      return { sections: [{ id: "inverters", error: true }] };
    }
    const selectedInverters = response.inverters.slice(0, opsLimit(widget));
    const sections = [
      {
        id: "inverters",
        rows: selectedInverters.map((entry, index) => {
          const inv = valuesOf(entry.INV)[0] ?? {};
          const ac = valuesOf(entry.AC);
          const powers = ac.map((channel) => solarMetric(channel, "Power", "W", "watts", "power").value);
          const outputPower =
            powers.length && powers.every((value) => value !== null)
              ? powers.reduce((sum, value) => sum + value, 0)
              : null;
          // Report instantaneous readings only if the inverter is explicitly reachable.
          const readings =
            entry.reachable === true
              ? values(
                  fields.has("power") ? valueOf("power", outputPower, "watts") : undefined,
                  fields.has("yield")
                    ? [
                        solarMetric(inv, "YieldDay", "Wh", "wattHours", "yieldDay"),
                        solarMetric(inv, "YieldTotal", "kWh", "kilowattHours", "yieldTotal"),
                      ]
                    : [],
                  fields.has("temperature")
                    ? solarMetric(inv, "Temperature", "°C", "celsius", "temperature")
                    : undefined,
                  fields.has("efficiency") ? solarMetric(inv, "Efficiency", "%", "percent", "efficiency") : undefined,
                )
              : [];
          return row(
            index,
            "inverter",
            values(
              readings,
              when(fields, "limit", number(entry.limit_absolute), "watts"),
              when(fields, "dataAge", number(entry.data_age), "duration"),
            ),
            fields.has("status")
              ? entry.reachable === false
                ? "offline"
                : entry.reachable === true
                  ? entry.producing === true
                    ? "producing"
                    : entry.producing === false
                      ? "idle"
                      : "online"
                  : "unknown"
              : undefined,
            fields.has("names") ? safeName(entry.name) : undefined,
          );
        }),
      },
    ];
    for (const [key, label] of [
      ["AC", "ac"],
      ["DC", "dc"],
    ])
      if (fields.has(label)) {
        const channels = selectedInverters
          .flatMap((entry, index) =>
            entry.reachable === true
              ? valuesOf(entry[key]).map((channel, channelIndex) => ({ channel, index, channelIndex }))
              : [],
          )
          .slice(0, opsLimit(widget));
        sections.push({
          id: label,
          rows: channels.map(({ channel, index, channelIndex }, id) =>
            row(
              id,
              label,
              values(
                valueOf("inverter", index + 1),
                valueOf("channel", channelIndex + 1),
                solarMetric(channel, "Power", "W", "watts", label === "ac" ? "power" : "dcPower"),
                solarMetric(channel, "Voltage", "V", "volts", "voltage"),
                solarMetric(channel, "Current", "A", "amps", "currentAmp"),
                label === "ac" ? solarMetric(channel, "Frequency", "Hz", "hertz", "frequency") : undefined,
              ),
            ),
          ),
        });
      }
    return { sections };
  },
};
const spoolman = {
  async read(widget) {
    const fields = selected(widget);
    if (!fields.size) return { sections: [] };
    return {
      sections: [
        await section("spools", async () =>
          list(await read(widget, "/api/v1/spool", widget.key ? { "X-API-Key": widget.key } : {}))
            .filter(
              (spool) =>
                spool.archived !== true &&
                (!Array.isArray(widget.spoolIds) ||
                  !widget.spoolIds.length ||
                  widget.spoolIds.some((id) => String(id) === String(spool.id))),
            )
            .slice(0, opsLimit(widget))
            .map((spool, index) => {
              const initial = number(spool.initial_weight),
                remaining = number(spool.remaining_weight);
              const percent =
                initial > 0 && remaining !== null && remaining <= initial ? (100 * remaining) / initial : null;
              return row(
                index,
                "spool",
                values(
                  fields.has("weight")
                    ? [
                        valueOf("remainingWeight", remaining, "grams"),
                        valueOf("usedWeight", number(spool.used_weight), "grams"),
                      ]
                    : [],
                  fields.has("length")
                    ? [
                        valueOf("remainingLength", scaled(spool.remaining_length, 0.001), "meters"),
                        valueOf("usedLength", scaled(spool.used_length, 0.001), "meters"),
                      ]
                    : [],
                  fields.has("progress") ? valueOf("remainingPercent", percent, "percent") : undefined,
                  fields.has("material") ? valueOf("material", safeName(spool.filament?.material), "text") : undefined,
                  fields.has("dates") ? valueOf("lastUsed", date(spool.last_used), "date") : undefined,
                ),
                undefined,
                fields.has("names") ? safeName(spool.filament?.name) : undefined,
              );
            }),
        ),
      ],
    };
  },
};

export const telemetryReaders = { apcups, pterodactyl, frigate, moonraker, opendtu, spoolman };
