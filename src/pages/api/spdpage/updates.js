import { requireEdit } from "spdpage/server/edit-access";
import { updatesOverview } from "spdpage/server/updates";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

// For the page of the settings: what Dozzle says now and which container belongs to which tile.
async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).end();
  try {
    return res.json(await updatesOverview());
  } catch (error) {
    logger.error("Newer versions: %s", error?.message ?? error);
    return res.status(500).json({ error: "updates" });
  }
}

export default withAuth(requireEdit(handler));
