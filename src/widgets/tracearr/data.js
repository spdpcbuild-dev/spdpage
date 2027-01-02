import { asJson } from "utils/proxy/api-helpers";

export function tracearrView(widget) {
  return ["summary", "details", "both"].includes(widget.view)
    ? widget.view
    : String(widget.extended) === "true"
      ? "summary"
      : "details";
}

// The v1 summary API formats bitrate via shared formatBitrate(kbps).
// Only its documented unit-bearing strings are accepted; the server's dash is unknown.
export function reportedBitrate(value) {
  const match = typeof value === "string" && /^(\d+(?:\.\d+)?) (kbps|Mbps|Gbps)$/.exec(value);
  if (!match) return null;
  const result = Number(match[1]) * { kbps: 1000, Mbps: 1e6, Gbps: 1e9 }[match[2]];
  return Number.isFinite(result) ? result : null;
}

export function tracearrProjection(raw, widget) {
  const data = asJson(raw);
  if (!data || !data.summary) return {};
  const { total, transcodes, directPlays, totalBitrate } = data.summary;
  const count = (value) => (Number.isFinite(value) && value >= 0 ? value : null);
  const summary = {
    total: count(total),
    transcodes: count(transcodes),
    directPlays: count(directPlays),
    totalBitrate: reportedBitrate(totalBitrate) === null ? null : totalBitrate,
  };
  if (tracearrView(widget) === "summary") return { summary };
  if (!Array.isArray(data.data)) return { summary };
  return {
    summary,
    data: data.data.map((item, index) => ({
      id: index,
      mediaType: item.mediaType,
      mediaTitle: item.mediaTitle,
      showTitle: item.showTitle,
      seasonNumber: item.seasonNumber,
      episodeNumber: item.episodeNumber,
      durationMs: item.durationMs,
      progressMs: item.progressMs,
      state: item.state,
      videoDecision: item.videoDecision,
      audioDecision: item.audioDecision,
      ...(String(widget.enableUser) === "true" && { username: item.username }),
    })),
  };
}
