import getRawBody from "raw-body";

import { createBackup, restoreBackup } from "spdpage/server/backup";
import { requireEdit } from "spdpage/server/edit-access";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

export const config = { api: { bodyParser: false, responseLimit: false } };

// Headers carry only plain letters, so the browser sends the password percent-encoded.
function password(req) {
  const value = req.headers["x-spdpage-password"];
  if (!value) return null;
  try {
    return decodeURIComponent(value).slice(0, 200);
  } catch {
    return null;
  }
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const secret = password(req);
      if (secret !== null && secret.length < 8) return res.status(422).json({ error: "short" });
      const zip = await createBackup(secret);
      const day = new Date().toISOString().slice(0, 10);
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename="spdpage-backup-${day}.zip"`);
      return res.send(zip);
    }
    if (req.method === "POST") {
      const body = await getRawBody(req, { limit: "200mb" });
      return res.json(await restoreBackup(body, { password: password(req), write: req.query.write === "1" }));
    }
    return res.status(405).end();
  } catch (error) {
    if (error.statusCode === 413) return res.status(413).json({ error: "tooLarge" });
    if (error.code && !error.errno) return res.status(422).json({ error: error.code, detail: error.message });
    logger.error("Backup: %s", error.message);
    return res.status(500).json({ error: "write" });
  }
}

export default withAuth(requireEdit(handler));
