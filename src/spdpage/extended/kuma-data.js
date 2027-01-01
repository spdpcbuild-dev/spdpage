// Uptime Kuma's read-only status page schema, including the 2.5.13 public heartbeat codes.
import { kumaHistoryCount, kumaMatches } from "./kuma-settings";

const states = ["down", "up", "pending", "maintenance"];
const statusOf = (value) => (Number.isInteger(value) && states[value]) || "unknown";
const list = (value) => (Array.isArray(value) ? value : []);
const string = (value) => (typeof value === "string" && value.trim() ? value : null);
const num = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
};
const nonnegative = (value) => (num(value) >= 0 ? num(value) : null);
const fraction = (value) => {
  const n = num(value);
  return n !== null && n >= 0 && n <= 1 ? n * 100 : null;
};
const safeUrl = (value) => {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
};
const incidentOf = (entry) => ({
  id: entry.id ?? null,
  title: string(entry.title),
  content: string(entry.content),
  created: string(entry.createdDate),
  updated: string(entry.lastUpdatedDate),
  style: string(entry.style),
  active: typeof entry.active === "boolean" ? entry.active : null,
});
export const publicIncidents = (data) =>
  (Array.isArray(data?.incidents) ? data.incidents : data?.incident ? [data.incident] : [])
    .filter((entry) => entry && entry.active !== false && entry.active !== 0 && entry.pin !== false)
    .map(incidentOf);
export const publicIncidentHistory = (data) =>
  Array.isArray(data?.incidents) ? data.incidents.filter(Boolean).slice(0, 10).map(incidentOf) : null;
const publicMaintenance = (data) =>
  list(data?.maintenanceList)
    .filter((entry) => entry && entry.active !== false && entry.active !== 0)
    .map((entry) => ({
      id: entry.id ?? null,
      title: string(entry.title),
      description: string(entry.description),
      status: string(entry.status),
      slots: list(entry.timeslotList).map((slot) => ({ start: string(slot?.startDate), end: string(slot?.endDate) })),
      dateRange: list(entry.dateRange).map(string),
      timezone: string(entry.timezone),
      strategy: string(entry.strategy),
    }));
const mean = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);

function monitorOf(monitor, heartbeat, widget) {
  const history = list(heartbeat?.heartbeatList?.[monitor.id])
    .filter((sample) => sample && typeof sample === "object")
    .slice(-kumaHistoryCount(widget))
    .map((sample) => ({ status: statusOf(sample.status), time: string(sample.time), ping: nonnegative(sample.ping) }));
  const current = history.at(-1);
  // Current is the most recent sample, not the most recent successful sample.
  const uptime = fraction(heartbeat?.uptimeList?.[`${monitor.id}_24`] ?? heartbeat?.uptimeList?.[monitor.id]);
  return {
    id: monitor.id,
    name: string(monitor.name),
    type: string(monitor.type),
    status: current?.status ?? "unknown",
    time: current?.time ?? null,
    currentPing: current?.ping ?? null,
    averagePing: mean(history.map(({ ping }) => ping).filter((ping) => ping !== null)),
    uptime,
    history,
    certificateDays: num(monitor.certExpiryDaysRemaining),
    certificateValid: typeof monitor.validCert === "boolean" ? monitor.validCert : null,
    tags: list(monitor.tags)
      .filter((tag) => tag && string(tag.name))
      .map((tag) => ({ name: string(tag.name), value: string(tag.value) })),
    url: [true, 1, "1", "true"].includes(monitor.sendUrl) ? safeUrl(monitor.url) : null,
  };
}

export function kumaData(page, heartbeat, widget = {}) {
  // Older Homepage fixtures/status-page versions may omit the public catalogue; never include heartbeat-only
  // entries when a public catalogue exists (even if it is empty).
  const available = Array.isArray(page?.publicGroupList)
    ? page.publicGroupList
    : [{ id: null, name: null, monitorList: Object.keys(heartbeat?.heartbeatList ?? {}).map((id) => ({ id })) }];
  const groups = available
    .filter((group) => group && kumaMatches(widget.kumaGroups, group))
    .map((group) => ({
      id: group.id ?? null,
      name: string(group.name),
      monitors: list(group.monitorList)
        .filter((monitor) => monitor && monitor.id != null && kumaMatches(widget.kumaMonitors, monitor))
        .map((monitor) => monitorOf(monitor, heartbeat, widget)),
    }))
    .filter(({ monitors }) => monitors.length);
  const unique = [
    ...new Map(groups.flatMap(({ monitors }) => monitors).map((monitor) => [String(monitor.id), monitor])).values(),
  ];
  const counts = { up: 0, down: 0, pending: 0, maintenance: 0, unknown: 0 };
  unique.forEach(({ status }) => {
    counts[status] += 1;
  });
  return {
    groups,
    summary: { ...counts, uptime: mean(unique.map(({ uptime }) => uptime).filter((uptime) => uptime !== null)) },
    incidents: publicIncidents(page),
    maintenance: publicMaintenance(page),
  };
}
