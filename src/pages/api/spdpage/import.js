import { overview } from "spdpage/server/config-edit";
import { requireEdit } from "spdpage/server/edit-access";
import { forgetHosts } from "spdpage/server/hosts";
import { forgetLive } from "spdpage/server/live";
import { importFiles } from "spdpage/server/start";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

export const config = { api: { bodyParser: { sizeLimit: "40mb" } } };

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  try {
    const report = importFiles(req.body ?? {});
    forgetHosts();
    forgetLive();
    return res.json({ report, lastChange: overview().lastChange });
  } catch (error) {
    if (error.code && !error.errno) return res.status(422).json({ error: error.code, detail: error.message });
    logger.error("Could not import the files: %s", error.message);
    return res.status(500).json({ error: "write" });
  }
}

export default withAuth(requireEdit(handler));
