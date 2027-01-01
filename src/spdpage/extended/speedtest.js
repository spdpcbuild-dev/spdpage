import { speedtestCount } from "./amounts";
import { json, keep } from "./ask";

import { MINUTE, ReaderError } from "spdpage/gaming/reader";

// Current Tracker API (Homepage widget version 2); older widgets use unrelated legacy endpoints.
// The official ResultsController uses page[size], created_at sorting, and results:read.
const finite = (value) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);
const bits = (result, key) => finite(result[`${key}_bits`]) ?? (finite(result[key]) === null ? null : result[key] * 8);
const str = (value) => (typeof value === "string" && value.trim() ? value : null);

function measurement(result) {
  return {
    id: result.id,
    status: str(result.status),
    name: str(result.data?.server?.name),
    serverId: finite(result.data?.server?.id),
    download: bits(result, "download"),
    upload: bits(result, "upload"),
    ping: finite(result.ping),
    loss: finite(result.data?.packetLoss),
    time: str(result.data?.timestamp) ?? str(result.created_at),
  };
}

export const speedtest = {
  async read(widget) {
    if (Number(widget.version) !== 2) return { legacy: true, results: [] };
    if (!widget.key) throw new ReaderError("key");
    const count = speedtestCount(widget);
    return keep(widget, `speedtest:${count}`, MINUTE, async () => {
      const query = new URLSearchParams({ sort: "-created_at", "page[size]": String(count) });
      const response = await json(widget, `/api/v1/results?${query}`, {
        headers: { Authorization: `Bearer ${widget.key}` },
      });
      if (!Array.isArray(response.data)) throw new ReaderError("down");
      return {
        results: response.data
          .filter((result) => result && Number.isSafeInteger(result.id))
          .slice(0, count)
          .map(measurement),
      };
    });
  },
};
