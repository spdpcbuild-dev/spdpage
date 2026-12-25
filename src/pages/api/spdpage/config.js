import { apply, firstLinks, overview } from "spdpage/server/config-edit";
import { undo } from "spdpage/server/config-files";
import { requireEdit } from "spdpage/server/edit-access";
import { forgetHosts, importHosts } from "spdpage/server/hosts";
import { forgetLive } from "spdpage/server/live";
import { isSample } from "spdpage/server/start";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") return res.json(overview());
    if (req.method === "POST") {
      forgetHosts();
      forgetLive();
      if (req.body?.action === "importHosts") {
        await importHosts();
        return res.json(overview());
      }
      if (req.body?.action === "firstLinks") {
        return res.json(firstLinks({ ...req.body, fresh: isSample("services.yaml") }));
      }
      return res.json(apply(req.body));
    }
    if (req.method === "DELETE") {
      forgetHosts();
      forgetLive();
      undo();
      return res.json(overview());
    }
    return res.status(405).end();
  } catch (error) {
    if (error.code && error.name === "Error" && !error.errno) {
      return res.status(error.code === "changed" ? 409 : 422).json({ error: error.code, detail: error.message });
    }
    logger.error("Could not change the configuration: %s", error.message);
    return res.status(500).json({ error: "write" });
  }
}

export default withAuth(requireEdit(handler));
