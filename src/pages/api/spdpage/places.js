import { requireEdit } from "spdpage/server/edit-access";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";
import { cachedRequest } from "utils/proxy/http";

const logger = createLogger("spdpage");

// Towns by name, from Open-Meteo. No key is needed.
async function handler(req, res) {
  const query = typeof req.query.name === "string" ? req.query.name.trim().slice(0, 100) : "";
  const language = /^[a-z]{2}/.exec(String(req.query.language ?? ""))?.[0] ?? "en";
  if (req.method !== "GET" || query.length < 2) return res.json({ places: [] });
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({ name: query, count: "8", language, format: "json" });
  try {
    const answer = await cachedRequest(url.href, 60);
    const places = (answer?.results ?? []).map((item) => ({
      name: String(item.name),
      region: [item.admin1, item.country].filter(Boolean).join(", "),
      latitude: Number(item.latitude).toFixed(4),
      longitude: Number(item.longitude).toFixed(4),
      timezone: item.timezone ?? "",
    }));
    return res.json({ places });
  } catch (error) {
    logger.error("Could not look up the town: %s", error?.message ?? error);
    return res.status(502).json({ error: "places" });
  }
}

export default withAuth(requireEdit(handler));
