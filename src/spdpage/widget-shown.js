import { compactNetdataFields } from "./extended/netdata";
import { canonicalWidgetType } from "./widget-type";

import { FIELDS, playerOf, USUAL } from "widgets/battlenet/player";

// What a tile shows until something is chosen, when that is not everything; the same as in the component of the widget.
export const usual = {
  uptimekuma: ["up", "down", "uptime"],
  arcane: ["running", "stopped", "total", "image_updates"],
  argocd: ["apps", "synced", "outOfSync", "healthy"],
  backrest: ["num_success_latest", "num_failure_latest", "num_failure_30", "bytes_added_30"],
  bookorbit: ["books", "authors", "reading", "finished"],
  dispatcharr: ["channels", "streams"],
  dockhand: ["running", "total", "cpu", "memory"],
  dozzle: ["running", "stopped", "unhealthy", "updates"],
  duplicati: ["jobs", "errors", "lastBackup", "nextRun"],
  esphome: ["online", "offline", "offline_alt", "total"],
  fritzbox: ["connectionStatus", "uptime", "maxDown", "maxUp"],
  gamedig: ["map", "currentPlayers", "ping"],
  ghostfolio: ["gross_percent_today", "gross_percent_1y", "gross_percent_max"],
  gluetun: ["public_ip", "region", "country"],
  hbm: ["passed", "warning", "failed", "alarms"],
  hdhomerun: ["channels", "hd"],
  homebox: ["items", "locations", "totalValue"],
  jellyfin: ["movies", "series", "episodes", "songs"],
  karakeep: ["bookmarks", "favorites", "archived", "highlights"],
  maintainerr: ["itemsHandled", "episodesHandled", "moviesHandled", "reclaimable"],
  netbird: ["online", "users"],
  netdata: ["warnings", "criticals", "cpu", "ram", "rx", "tx"],
  netmap: ["total", "online", "offline", "latency"],
  nextcloud: ["freespace", "activeusers", "numfiles", "numshares"],
  ntfy: ["title", "message", "priority", "lastReceived"],
  omada: ["connectedAp", "activeUser", "alerts", "connectedGateways"],
  peanut: ["input_voltage", "output_voltage", "ups_load", "ups_realpower"],
  pangolin: ["sites", "resources", "targets", "traffic"],
  pfsense: ["load", "memory", "temp", "wanStatus"],
  photoprism: ["albums", "photos", "videos", "people"],
  pihole: ["queries", "blocked", "gravity"],
  psn: ["level", "platinum", "trophies", "plus"],
  qbittorrent: ["leech", "seed", "download", "upload"],
  sonarr: ["wanted", "queued", "series"],
  lidarr: ["wanted", "queued", "artists"],
  qui: ["leech", "download", "seed", "upload"],
  retroachievements: ["points", "rank", "mastered", "beaten"],
  riot: ["rank", "lp", "winRate", "level"],
  romm: ["platforms", "totalRoms", "saves", "states"],
  seerr: ["pending", "approved", "completed"],
  slskd: ["slskStatus", "downloads", "uploads", "sharedFiles"],
  stash: ["scenes", "images"],
  steam: ["level", "games", "played", "lately"],
  suwayomi: ["download", "nondownload", "read", "unread"],
  tailscale: ["address", "last_seen", "expires"],
  technitium: ["totalQueries", "totalAuthoritative", "totalCached", "totalServerFailure"],
  unraid: ["status", "cpu", "memoryPercent", "notifications"],
  urbackup: ["ok", "errored", "noRecent"],
  wallos: ["activeSubscriptions", "nextRenewingSubscription", "thisMonthlyCost", "nextMonthlyCost"],
  wargaming: ["battles", "wins", "damage", "rating"],
  wgeasy: ["connected", "enabled", "total"],
  zabbix: ["warning", "average", "high", "disaster"],
};
const kubernetes = ["applications", "services", "namespaces"];
const isOn = (value) => value === true || value === "true";

// Widgets whose numbers depend on their other settings.
const without =
  (...names) =>
  (fields) =>
    fields.filter((name) => !names.includes(name));
const variants = {
  authentik: ({ version }) => (Number(version) === 2 ? null : without("authorizationsLast24H")),
  azuredevops: ({ userEmail, repositoryId }) =>
    userEmail && repositoryId ? null : without("totalPrs", "myPrs", "approved"),
  battlenet: ({ player }) => FIELDS[playerOf(player)?.game],
  beszel: ({ systemId }) => (systemId ? without("systems", "up") : ["systems", "up"]),
  fileflows: ({ version }) => Number(version) === 2 && ["queue", "processing", "processed", "failed"],
  healthchecks: ({ uuid }) => !uuid && ["up", "down"],
  homeassistant: ({ custom }) => custom && [],
  komodo: ({ showSummary, showStacks }) => {
    if (isOn(showSummary)) return ["servers", "stacks", "containers"];
    return ["total", "running", isOn(showStacks) ? "down" : "stopped", "unhealthy", "unknown"];
  },
  lubelogger: ({ vehicleID }) => vehicleID && ["vehicle", "serviceRecords", "reminders", "nextReminder"],
  openmediavault: ({ method }) =>
    ({ "smart.getListBg": ["passed", "failed"], "downloader.getDownloadList": ["downloading", "total"] })[method] ?? [
      "running",
      "stopped",
      "total",
    ],
  portainer: ({ kubernetes: on }) => isOn(on) && kubernetes,
  qnap: ({ volume }) => without(volume ? "poolUsage" : "volumeUsage"),
};

// The numbers a widget can show with its present settings.
export function fieldsOf({ type, values }, { fields }) {
  const own = variants[type]?.(values ?? {});
  return (typeof own === "function" ? own(fields) : own) || fields;
}

// The numbers a tile shows now: the chosen ones, or its usual ones when nothing was chosen.
export function shownOf(widget, known) {
  if (widget.type === "netdata") return compactNetdataFields(widget.fields, widget.values?.netdataTrafficUnit);
  if (widget.fields) return widget.fields;
  const { type, values = {} } = widget;
  const offered = fieldsOf(widget, known);
  if ((type === "jellyfin" || type === "emby") && !isOn(values.enableBlocks)) return [];
  if (type === "beszel" && values.systemId) return ["name", "status", "cpu", "memory"];
  if (type === "komodo") return offered.slice(0, 4);
  if (type === "battlenet") return USUAL[playerOf(values.player)?.game] ?? USUAL.wow;
  return offered === known.fields ? (usual[canonicalWidgetType(type)] ?? offered) : offered;
}
