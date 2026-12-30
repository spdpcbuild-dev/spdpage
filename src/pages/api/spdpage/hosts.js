import { withProblems } from "spdpage/server/attention";
import { readHosts } from "spdpage/server/hosts";
import { withLive } from "spdpage/server/live";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const hosts = withProblems(await readHosts());
    const every = Number(req.query?.every);
    return res.json({
      hosts: every >= 1 && every <= 10 ? await withLive(hosts, every, [req.query.chart ?? []].flat()) : hosts,
    });
  } catch (error) {
    logger.error("Could not read the hosts: %s", error.message);
    return res.status(500).json({ error: "hosts" });
  }
}

export default withAuth(handler);
