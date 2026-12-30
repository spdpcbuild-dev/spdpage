import { readHosts } from "spdpage/server/hosts";
import { newsSince } from "spdpage/server/news";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const since = Number(req.query.since);
  if (req.method !== "GET" || !Number.isInteger(since) || since <= 0) return res.status(400).json({ error: "since" });
  const hosts = await readHosts().catch(() => []);
  try {
    return res.json({ news: await newsSince(since, hosts) });
  } catch (error) {
    logger.error("Since the last visit: %s", error?.message ?? error);
    return res.status(500).json({ error: "news" });
  }
}

export default withAuth(handler);
