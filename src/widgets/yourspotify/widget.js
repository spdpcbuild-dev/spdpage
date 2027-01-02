import { asJson } from "utils/proxy/api-helpers";
import genericProxyHandler from "utils/proxy/handlers/generic";

function readCount(data, artists = false) {
  const items = asJson(data);
  if (!Array.isArray(items)) return null;
  if (!items.length) return 0;
  if (artists) return Array.isArray(items[0]?.artists) ? items[0].artists.length : null;
  const count = items[0]?.count;
  return Number.isFinite(count) && count >= 0 ? count : null;
}

const widget = {
  api: "{url}/spotify/{endpoint}?token={key}",
  proxyHandler: genericProxyHandler,

  mappings: {
    songs: {
      endpoint: "songs_per",
      params: ["start", "timeSplit"],
      map: (data) => readCount(data),
    },
    time: {
      endpoint: "time_per",
      params: ["start", "timeSplit"],
      map: (data) => readCount(data),
    },
    artists: {
      endpoint: "different_artists_per",
      params: ["start", "timeSplit"],
      map: (data) => readCount(data, true),
    },
  },
};

export default widget;
