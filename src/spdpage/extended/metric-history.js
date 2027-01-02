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
  lubelogger: make("lubelogger", { vehicles: number, serviceRecords: number, reminders: number }),
  tandoor: make("tandoor", { recipes: number, keywords: number, users: number }),
  wallos: make("wallos", { activeSubscriptions: number }),
  ghostfolio: make("ghostfolio", {
    gross_percent_today: percent,
    gross_percent_1y: percent,
    gross_percent_max: percent,
  }),
  sparkyfitness: make("sparkyfitness", { eaten: number, burned: number, remaining: number, steps: number }),
  hbm: make("hbm", {
    passed: number,
    warning: number,
    failed: number,
    alarms: number,
    hosts: number,
    queued: number,
    schedules: number,
  }),
  homebox: make("homebox", {
    items: number,
    totalWithWarranty: number,
    locations: number,
    labels: number,
    users: number,
  }),
  mealie: make("mealie", { recipes: number, categories: number, tags: number, users: number }),
  paperlessngx: make("paperlessngx", { inbox: number, total: number }),
  plantit: make("plantit", { plants: number, events: number, photos: number, species: number }),
  changedetectionio: make("changedetectionio", { diffsDetected: number, totalObserved: number }),
  freshrss: make("freshrss", { unread: number, subscriptions: number }),
  miniflux: make("miniflux", { unread: number, read: number }),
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
  sabnzbd: make("sabnzbd", { rate, queue: number }),
  atsumeru: make("atsumeru", { series: number, archives: number, chapters: number, categories: number }),
  booklore: make("booklore", { libraries: number, books: number }),
  bookorbit: make("bookorbit", { books: number, authors: number, series: number, storage: "common.bbytes" }),
  calibreweb: make("calibreweb", { books: number, authors: number, categories: number, series: number }),
  channelsdvrserver: make("channelsdvrserver", {
    shows: number,
    recordings: number,
    scheduled: number,
    passes: number,
  }),
  ombi: make("ombi", { pending: number, approved: number, available: number }),
  suwayomi: make("suwayomi", { download: number, nondownload: number }),
  tubearchivist: make("tubearchivist", { downloads: number, videos: number, channels: number, playlists: number }),
  karakeep: make("karakeep", {
    bookmarks: number,
    favorites: number,
    archived: number,
    highlights: number,
    lists: number,
    tags: number,
  }),
  linkwarden: make("linkwarden", { links: number, collections: number, tags: number }),
  mailcow: make("mailcow", { domains: number, mailboxes: number, mails: number, storage: bytes }),
  trilium: make("trilium", { notesCount: number, dbSize: bytes }),
  vikunja: make("vikunja", { projects: number, tasks7d: number, tasksOverdue: number, tasksInProgress: number }),
  hdhomerun: make("hdhomerun", {
    channels: number,
    hd: number,
    signalStrength: percent,
    signalQuality: percent,
    symbolQuality: percent,
  }),
  gamedig: make("gamedig", { players: number, ping: "milliseconds", maxPlayers: number, bots: number }),
  minecraft: make("minecraft", { players: number, latency: "milliseconds" }),
  mastodon: make("mastodon", { user_count: number, status_count: number, domain_count: number }),
  azuredevops: make("azuredevops", { totalPrs: number, myPrs: number, approved: number }),
  gitlab: make("gitlab", { projects: number, merges: number, issues: number, groups: number }),
  dispatcharr: make("dispatcharr", {
    streams: number,
    clients: number,
    channels: number,
    aggregateBitrate: "common.bitrate",
  }),
  tracearr: make("tracearr", { streams: number, transcodes: number, directplay: number, bitrate: "common.bitrate" }),
  xteve: make("xteve", { streams_active: number, streams_all: number, streams_xepg: number }),
  yourspotify: make("yourspotify", { songs: number, time: "common.duration", artists: number }),
};

// Private financial, household and health observations require an explicitly selected chart.
// Enabling extended mode alone is not consent to keep these samples.
const privateChartTypes = new Set(["lubelogger", "wallos", "ghostfolio", "sparkyfitness", "yourspotify"]);
export const metricRequiresOptIn = (type) => privateChartTypes.has(type);
const privacyLabels = [
  "Private readings: charts stay off until individually selected.",
  "Dane prywatne: wykresy są wyłączone do indywidualnego wyboru.",
  "Private Messwerte: Diagramme bleiben bis zur Einzelauswahl ausgeschaltet.",
  "Datos privados: los gráficos permanecen desactivados hasta seleccionarlos individualmente.",
  "Données privées : les graphiques restent désactivés tant qu’ils ne sont pas sélectionnés.",
  "Dati privati: i grafici restano disattivati fino alla selezione individuale.",
];
export function metricPrivacyHint(language = "en") {
  return privacyLabels[
    Math.max(0, ["en", "pl", "de", "es", "fr", "it"].indexOf(language.toLowerCase().split(/[-_]/)[0]))
  ];
}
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
  if (typeof option !== "string" || option === "") return metricRequiresOptIn(type) ? [] : available.slice(0, 2);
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

export function appendMetric(history, id, value, at, policy = null) {
  const previous = history[id] ?? [];
  const samples = policy ? previous.filter((point) => point.at >= at - policy.seconds * 1000) : previous;
  const limit = policy ? Math.max(2, Math.ceil((policy.seconds * 1000) / policy.sample)) : HISTORY_LIMIT;
  if ((!samples.length && value === null) || (samples.length && samples[samples.length - 1].value === value))
    return samples.length === previous.length ? history : { ...history, [id]: samples };
  // Only actual changes observed by the provider are recorded. Bound successful
  // changes to the common cadence, but never suppress an unavailable gap.
  if (
    policy &&
    value !== null &&
    samples.at(-1)?.value !== null &&
    at - (samples.at(-1)?.at ?? -Infinity) < policy.sample * 0.9
  )
    return { ...history, [id]: [...samples.slice(0, -1), { at, value }].slice(-limit) };
  return { ...history, [id]: [...samples, { at, value }].slice(-limit) };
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
