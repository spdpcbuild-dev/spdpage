import {
  checkBackup,
  deleteBackup,
  makeBackup,
  publicAutoBackup,
  readBackup,
  saveAutoBackup,
} from "spdpage/server/auto-backup";
import { requireEdit } from "spdpage/server/edit-access";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

export const config = { api: { responseLimit: false } };

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET" && req.query.file) {
      const zip = readBackup(req.query.file);
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename="${req.query.file}"`);
      return res.send(zip);
    }
    if (req.method === "GET") return res.json(publicAutoBackup());
    if (req.method === "PUT") {
      saveAutoBackup(req.body);
      await checkBackup(); // the first one is there at once
    } else if (req.method === "POST") await makeBackup();
    else if (req.method === "DELETE") deleteBackup(req.query.file);
    else return res.status(405).end();
    return res.json(publicAutoBackup());
  } catch (error) {
    if (error.code && !error.errno) return res.status(422).json({ error: error.code, detail: error.message });
    logger.error("Automatic backup: %s", error.message);
    return res.status(500).json({ error: "write" });
  }
}

export default withAuth(requireEdit(handler));
