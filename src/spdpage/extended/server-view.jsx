import { useTranslation } from "next-i18next/pages";

import useText from "../text";

import { Rows } from "./rows";
import { chooseRows, numeric, serverLabel, serverSelection } from "./server-fields";
import { Problem } from "./use-extended";

import useWidgetAPI from "utils/proxy/use-widget-api";

const dotFor = (value) =>
  ({
    online: "good",
    healthy: "good",
    passed: "good",
    offline: "bad",
    unhealthy: "bad",
    critical: "bad",
    unreachable: "bad",
    warning: "wait",
    paused: "wait",
    failedSmart: "bad",
    failedScrutiny: "bad",
    failedBoth: "bad",
  })[value] ?? "off";
const present = (value) => value !== undefined && value !== null && value !== "";

function useServerPresentation(widget) {
  const language = useText().language;
  const { t } = useTranslation();
  const label = (name) => serverLabel(name, language);
  const fields = serverSelection(widget.type, widget.serverDetails);
  const number = (value) => numeric(value, (v) => t("common.number", { value: v, maximumFractionDigits: 2 }));
  const percent = (value) => numeric(value, (v) => t("common.percent", { value: v, maximumFractionDigits: 2 }));
  const bytes = (value) => numeric(value, (v) => t("common.bytes", { value: v, maximumFractionDigits: 1 }));
  const temp = (value) => numeric(value, (v) => `${number(v)} °C`);
  const date = (value) => {
    if (!present(value)) return undefined;
    const time = new Date(typeof value === "number" ? value * 1000 : value);
    return Number.isNaN(time.getTime()) || time.getTime() <= 0 ? undefined : time.toLocaleString(language);
  };
  const make = ({ id, name, host, status, detail }) => ({
    id,
    name,
    host,
    dot: fields.includes("status") ? dotFor(status) : undefined,
    detail: fields.includes("status") && status ? label(status) : undefined,
    note: Object.entries(detail ?? {})
      .filter(([key, value]) => fields.includes(key) && present(value))
      .map(([key, value]) => `${label(key)}: ${value}`)
      .join(" · "),
  });
  const list = (title, rows) => (
    <div className="sp-server-readings">
      <Rows
        title={label(title)}
        rows={chooseRows(rows, widget.serverSelection, widget.serverLimit)}
        empty={label("empty")}
      />
    </div>
  );
  return { fields, label, number, percent, bytes, temp, date, make, list, t };
}

export function NetmapDetails({ widget }) {
  const { data, error } = useWidgetAPI(widget, "devices");
  const { label, number, percent, date, make, list } = useServerPresentation(widget);
  if (error || (data && !Array.isArray(data))) return <Problem reason="down" />;
  if (!data) return null;
  const rows = data
    .filter((item) => item.device_id != null)
    .map((item) =>
      make({
        id: item.device_id,
        name: item.display_name || item.hostname || item.ip_address || String(item.device_id),
        status: item.monitoring_paused ? "paused" : item.status,
        detail: {
          ip: item.ip_address,
          type: item.device_type,
          site: item.site_name,
          group: item.topology_group,
          health: item.health_status && label(item.health_status),
          expected: item.expected_status && label(item.expected_status),
          latency: numeric(item.avg_rtt_24h, (v) => `${number(v)} ms`),
          uptime24: numeric(item.uptime_24h, (v) => percent(v * 100)),
          uptime7: numeric(item.uptime_7d, (v) => percent(v * 100)),
          checked: date(item.last_checked),
          downSince: date(item.down_since),
          history:
            Array.isArray(item.rtt_sparkline) && item.rtt_sparkline.some(Number.isFinite)
              ? item.rtt_sparkline
                  .slice(-10)
                  .map((v) => numeric(v, (n) => `${number(n)} ms`) ?? "–")
                  .join(" / ")
              : undefined,
        },
      }),
    );
  return list("devices", rows);
}

const checkmkHostState = { 0: "online", 1: "offline", 2: "unreachable", 3: "unknown" };
const checkmkServiceState = { 0: "healthy", 1: "warning", 2: "critical", 3: "unknown" };
export function CheckmkDetails({ widget }) {
  const { fields, date, make, list } = useServerPresentation(widget);
  const { data: hostData, error: hostError } = useWidgetAPI(widget, fields.includes("hosts") ? "host_details" : "");
  const { data: serviceData, error: serviceError } = useWidgetAPI(
    widget,
    fields.includes("services") ? "service_details" : "",
  );
  const toHost = (item) => {
    const row = item.extensions ?? {};
    return make({
      id: item.id ?? row.name,
      name: row.name || item.title || item.id,
      status: checkmkHostState[row.state],
      detail: { checked: date(row.last_check), output: row.plugin_output },
    });
  };
  const toService = (item) => {
    const row = item.extensions ?? {};
    return make({
      id: item.id ?? `${row.host_name}/${row.description}`,
      name: row.description ? `${row.host_name ?? ""} · ${row.description}` : item.title || item.id,
      host: row.host_name,
      status: checkmkServiceState[row.state],
      detail: { checked: date(row.last_check), output: row.plugin_output },
    });
  };
  return (
    <>
      {fields.includes("hosts") &&
        (hostError ? (
          <Problem reason="down" />
        ) : (
          Array.isArray(hostData?.value) && list("hosts", hostData.value.map(toHost))
        ))}
      {fields.includes("services") &&
        (serviceError ? (
          <Problem reason="down" />
        ) : (
          Array.isArray(serviceData?.value) && list("services", serviceData.value.map(toService))
        ))}
    </>
  );
}

export function BeszelDetails({ widget }) {
  const { data, error } = useWidgetAPI(widget, "systems");
  const { number, percent, temp, date, make, list, t } = useServerPresentation(widget);
  if (error || (data && !Array.isArray(data.items))) return <Problem reason="down" />;
  if (!data) return null;
  const items = data.items.filter(
    (item) => !widget.systemId || item.id === widget.systemId || item.name === widget.systemId,
  );
  return list(
    "hosts",
    items.map((item) => {
      const info = item.info ?? {};
      return make({
        id: item.id,
        name: item.name ?? item.id,
        status: { up: "online", down: "offline", paused: "paused" }[item.status] ?? item.status,
        detail: {
          cpu: percent(info.cpu),
          memory: percent(info.mp),
          disk: percent(info.dp),
          gpu: percent(info.g),
          temp: temp(info.dt),
          network: numeric(info.bb, (v) => t("common.byterate", { value: v, maximumFractionDigits: 1 })),
          load: Array.isArray(info.la) ? info.la.map(number).filter(present).join(" / ") : undefined,
          uptime: numeric(info.u, (v) => t("common.duration", { value: v })),
          services:
            Array.isArray(info.sv) && info.sv.length >= 2 ? `${info.sv[0] - info.sv[1]} / ${info.sv[0]}` : undefined,
          updates: number(info.pu?.[0]),
          battery: percent(info.bat?.[0]),
          agent: info.v,
          checked: date(item.updated),
        },
      });
    }),
  );
}

const scrutinyState = { 0: "passed", 1: "failedSmart", 2: "failedScrutiny", 3: "failedBoth" };
export function ScrutinyDetails({ widget }) {
  const { data, error } = useWidgetAPI(widget, "summary");
  const { number, bytes, temp, date, make, list } = useServerPresentation(widget);
  if (error || (data && !data.data?.summary)) return <Problem reason="down" />;
  if (!data) return null;
  return list(
    "drives",
    Object.entries(data.data.summary)
      .filter(([, item]) => item?.device && !item.device.archived)
      .map(([id, { device, smart, temp_history: history }]) =>
        make({
          id,
          name: device.friendly_name || device.label || device.device_name || device.model_name || id,
          host: device.host_id,
          status: scrutinyState[device.device_status] ?? "unknown",
          detail: {
            hosts: device.host_id,
            model: device.model_name,
            capacity: bytes(device.capacity),
            firmware: device.firmware,
            protocol: device.device_protocol,
            temp: temp(smart?.temp),
            hours: number(smart?.power_on_hours),
            checked: date(smart?.collector_date),
            history: Array.isArray(history)
              ? history
                  .filter((entry) => Number.isFinite(entry.temp) && present(date(entry.date)))
                  .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
                  .slice(-10)
                  .map((entry) => `${date(entry.date)}: ${temp(entry.temp)}`)
                  .join(" / ")
              : undefined,
          },
        }),
      ),
  );
}

export function TrueNasDetails({ widget }) {
  const supported = Number(widget.version ?? 1) >= 2;
  const { data, error } = useWidgetAPI(widget, supported ? "disks" : "");
  const { label, bytes, make, list } = useServerPresentation(widget);
  if (!supported) return <p className="gaming-note">{label("truenasVersion")}</p>;
  if (error || (data && !Array.isArray(data))) return <Problem reason="down" />;
  if (!data) return null;
  return list(
    "drives",
    data.map((disk) =>
      make({
        id: disk.name,
        name: disk.name,
        detail: {
          model: disk.model,
          type: disk.type === "UNKNOWN" ? undefined : disk.type,
          capacity: bytes(disk.size),
        },
      }),
    ),
  );
}
