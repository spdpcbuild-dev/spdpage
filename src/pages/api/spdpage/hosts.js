import { readHosts } from "spdpage/server/hosts";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    return res.json({ hosts: await readHosts() });
  } catch (error) {
    logger.error("Could not read the hosts: %s", error.message);
    return res.status(500).json({ error: "hosts" });
  }
}

export default withAuth(handler);
