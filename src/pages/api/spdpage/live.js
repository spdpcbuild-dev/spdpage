import { livePoints } from "spdpage/server/live";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" || typeof req.query.host !== "string") return res.status(400).json({ error: "host" });
  try {
    const result = await livePoints(req.query.host, req.query.every);
    return result ? res.json({ ...result, last: undefined }) : res.status(404).json({ error: "host" });
  } catch (error) {
    logger.error("Live readings: %s", error.message);
    return res.status(500).json({ error: "live" });
  }
}

export default withAuth(handler);
