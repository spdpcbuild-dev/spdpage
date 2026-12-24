import { alertStatus, publicAlerts, saveAlerts, testAlert } from "spdpage/server/alerts";
import { requireEdit } from "spdpage/server/edit-access";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") return res.json({ settings: publicAlerts(), status: alertStatus() });
    if (req.method === "PUT") return res.json({ settings: publicAlerts(saveAlerts(req.body)), status: alertStatus() });
    if (req.method === "POST") return res.json({ problem: await testAlert(req.body?.channel, req.body?.settings) });
    return res.status(405).end();
  } catch (error) {
    if (error.code && !error.errno) return res.status(422).json({ error: error.code, detail: error.message });
    logger.error("Could not change the notifications: %s", error.message);
    return res.status(500).json({ error: "write" });
  }
}

export default withAuth(requireEdit(handler));
