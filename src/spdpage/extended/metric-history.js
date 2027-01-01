// Explicitly audited numeric values already supplied to the compact Block components.
// Keys are Block field/label keys; units match the upstream widget's numeric value,
// not its localized display string. Do not opt in strings, identifiers or credentials.
const make = (prefix, units) =>
  Object.fromEntries(Object.entries(units).map(([field, format]) => [`${prefix}.${field}`, format]));

const bytes = "common.bytes";
const rate = "common.byterate";
const percent = "common.percent";
const number = "common.number";
const transfer = { download: rate, upload: rate };
const torrentTotals = { ...transfer, leech: number, seed: number };

export const metricFields = {
  diskstation: {
    ...make("diskstation", { volumeAvailable: "common.bbytes", uptime: "common.duration" }),
    ...make("resources", { cpu: percent, mem: percent }),
  },
  qnap: make("qnap", {
    cpuUsage: percent,
    memUsage: percent,
    systemTempC: "celsius",
    poolUsage: percent,
    volumeUsage: percent,
  }),
  truenas: make("truenas", { load: number, alerts: number, uptime: "common.duration" }),
  openmediavault: make("openmediavault", {
    running: number,
    stopped: number,
    total: number,
    passed: number,
    failed: number,
    downloading: number,
  }),
  unifi_drive: make("unifi_drive", { used: bytes, available: bytes, total: bytes }),
  arcane: make("arcane", {
    running: number,
    stopped: number,
    total: number,
    images: number,
    images_used: number,
    images_unused: number,
    image_updates: number,
  }),
  filebrowser: make("filebrowser", { available: bytes, used: bytes, total: bytes }),
  omada: make("omada", {
    connectedAp: number,
    activeUser: number,
    alerts: number,
    connectedGateways: number,
    connectedSwitches: number,
  }),
  evcc: make("evcc", { pv_power: "watts", grid_power: "watts", home_power: "watts", charge_power: "watts" }),
  gatus: make("gatus", { uptime: percent, up: number, down: number }),
  healthchecks: make("healthchecks", { up: number, down: number }),
  prometheus: make("prometheus", { targets_up: number, targets_down: number, targets_total: number }),
  docker: make("docker", { cpu: percent, mem: bytes, rx: bytes, tx: bytes }),
  proxmox: make("resources", { cpu: percent, mem: percent }),
  pfsense: make("pfsense", { load: number, memory: percent, temp: "celsius", disk: percent }),
  opnsense: make("opnsense", { cpu: percent, wanUpload: bytes, wanDownload: bytes }),
  unraid: make("unraid", {
    cpu: percent,
    memoryAvailable: "common.bbytes",
    memoryUsed: "common.bbytes",
    memoryPercent: percent,
    arrayUsedSpace: bytes,
    arrayFree: bytes,
    arrayUsedPercent: percent,
    notifications: number,
  }),
  fritzbox: make("fritzbox", {
    down: rate,
    up: rate,
    maxDown: rate,
    maxUp: rate,
    received: bytes,
    sent: bytes,
    uptime: "common.duration",
  }),
  strelaysrv: make("strelaysrv", { dataRelayed: bytes, numActiveSessions: number, numConnections: number }),
  myspeed: make("myspeed", { download: "common.bitrate", upload: "common.bitrate", ping: "milliseconds" }),
  nzbget: make("nzbget", { rate, remaining: bytes, downloaded: bytes }),
  pyload: make("pyload", { speed: rate, active: number, queue: number, total: number }),
  transmission: make("transmission", torrentTotals),
  deluge: make("deluge", torrentTotals),
  flood: make("flood", torrentTotals),
  qui: make("qui", {
    download: "common.bibyterate",
    upload: "common.bibyterate",
    total: number,
    errored: number,
    freeSpace: "common.bbytes",
  }),
  tdarr: make("tdarr", { saved: bytes }),
  jdownloader: make("jdownloader", {
    downloadTotalBytes: bytes,
    downloadBytesRemaining: bytes,
    downloadSpeed: rate,
    downloadCount: number,
  }),
  rutorrent: make("rutorrent", { active: number, ...transfer }),
  syncthing: make("syncthing", { synced: percent, connected: number, errors: number, storage: "common.bbytes" }),
  argocd: make("argocd", {
    apps: number,
    synced: number,
    outOfSync: number,
    healthy: number,
    progressing: number,
    degraded: number,
    suspended: number,
    missing: number,
  }),
  watchtower: make("watchtower", {
    containers_scanned: number,
    containers_updated: number,
    containers_failed: number,
  }),
  zabbix: make("zabbix", {
    warning: number,
    disaster: number,
    unclassified: number,
    information: number,
    average: number,
    high: number,
  }),
  autobrr: make("autobrr", { approvedPushes: number, rejectedPushes: number, filters: number, indexers: number }),
  develancacheui: make("develancacheui", { cachehitbytes: bytes, cachemissbytes: bytes }),
  downloadstation: make("downloadstation", torrentTotals),
  fileflows: make("fileflows", { queue: number, processing: number, processed: number, failed: number }),
  medusa: make("medusa", { wanted: number, queued: number, series: number }),
  mylar: make("mylar", { series: number, issues: number, wanted: number }),
  readarr: make("readarr", { wanted: number, queued: number, books: number }),
  slskd: make("slskd", { downloads: number, uploads: number, sharedFiles: number }),
  sportarr: make("sportarr", { wanted: number, queued: number, leagues: number }),
  unmanic: make("unmanic", { active_workers: number, total_workers: number, records_total: number }),
  esphome: make("esphome", { online: number, offline: number, offline_alt: number, unknown: number, total: number }),
  octoprint: make("octoprint", { temp_tool: "celsius", temp_bed: "celsius", job_completion: percent }),
};

export const hasMetricHistory = (type) => Object.hasOwn(metricFields, type);

// These providers expose mutually exclusive metrics depending on the configured method or volume.
export function metricOptions(type, method) {
  const available = Object.keys(metricFields[type] ?? {});
  if (type !== "openmediavault") return available;
  const names = {
    "services.getStatus": ["running", "stopped", "total"],
    "smart.getListBg": ["passed", "failed"],
    "downloader.getDownloadList": ["downloading", "total"],
  }[method];
  return names ? available.filter((id) => names.includes(id.split(".")[1])) : available;
}

export function selectedMetrics(type, option, method) {
  const available = metricOptions(type, method);
  if (typeof option !== "string" || option === "") return available.slice(0, 2);
  return available.filter((field) => option.split(",").includes(field));
}

export function selectMetric(type, current, field, enabled, method) {
  const selected = new Set(selectedMetrics(type, current, method));
  if (enabled) selected.add(field);
  else selected.delete(field);
  return (
    metricOptions(type, method)
      .filter((key) => selected.has(key))
      .join(",") || "none"
  );
}

export function metricValue(value, highlightValue, metricRaw) {
  const raw = metricRaw !== undefined ? metricRaw : highlightValue === undefined ? value : highlightValue;
  // Never coerce null, numeric strings, localized numbers, boolean values, or text.
  return typeof raw === "number" && Number.isFinite(raw) ? raw : null;
}

export const HISTORY_LIMIT = 120;

export function appendMetric(history, id, value, at) {
  const samples = history[id] ?? [];
  if ((!samples.length && value === null) || (samples.length && samples[samples.length - 1].value === value))
    return history;
  return { ...history, [id]: [...samples, { at, value }].slice(-HISTORY_LIMIT) };
}

// Plot only actual observed samples; the M commands explicitly break the line on unavailable data.
export function metricSeries(samples) {
  const usable = samples.filter(({ value }) => value !== null);
  if (!usable.length) return null;
  const min = Math.min(...usable.map(({ value }) => value));
  const max = Math.max(...usable.map(({ value }) => value));
  const first = samples[0].at;
  const last = samples[samples.length - 1].at;
  const span = last - first || 1;
  const scale = Math.max(Math.abs(min), Math.abs(max)) || 1;
  const spread = max / scale - min / scale;
  let gap = true;
  const points = [];
  const commands = [];
  for (const { at, value } of samples) {
    if (value === null) {
      gap = true;
    } else {
      const x = 4 + ((at - first) / span) * 292;
      const y = spread ? 75 - ((value / scale - min / scale) / spread) * 70 : 40;
      commands.push(`${gap ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`);
      points.push({ x, y, at });
      gap = false;
    }
  }
  return { path: commands.join(" "), points, min, max, first, last, value: samples[samples.length - 1].value };
}
