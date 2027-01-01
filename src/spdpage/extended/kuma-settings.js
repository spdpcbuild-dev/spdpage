// Named settings shared by the widget, editor and public status-page reader.
export const kumaSwitches = {
  kumaShowGroups: true,
  kumaShowMonitors: true,
  kumaStatus: true,
  kumaType: false,
  kumaLastCheck: true,
  kumaUptime: true,
  kumaCurrentPing: true,
  kumaAveragePing: true,
  kumaHistory: true,
  kumaChart: false,
  kumaIncidents: true,
  kumaIncidentHistory: false,
  kumaMaintenance: true,
  kumaCertificate: true,
  kumaTags: true,
  kumaUrl: true,
};
export const kumaOptions = ["kumaGroups", "kumaMonitors", "kumaHistoryCount", ...Object.keys(kumaSwitches)];

export const kumaEnabled = (widget, name) =>
  widget[name] === undefined || widget[name] === null || widget[name] === ""
    ? kumaSwitches[name]
    : String(widget[name]) === "true";

export function kumaHistoryCount(widget) {
  const count = Number(widget.kumaHistoryCount);
  return Number.isFinite(count) && count >= 1 ? Math.min(100, Math.floor(count)) : 30;
}

const filter = (value) =>
  String(value ?? "")
    .split(/[,\n]/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
export const kumaMatches = (value, { id, name }) => {
  const parts = filter(value);
  return !parts.length || parts.includes(String(id).toLowerCase()) || parts.includes(String(name).toLowerCase());
};
