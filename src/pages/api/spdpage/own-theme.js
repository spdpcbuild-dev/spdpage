import { requireEdit } from "spdpage/server/edit-access";
import { deleteOwnTheme, saveOwnTheme } from "spdpage/server/own-themes";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "POST") return res.json({ id: saveOwnTheme(req.body ?? {}) });
    if (req.method === "DELETE") {
      deleteOwnTheme(req.body?.id);
      return res.json({});
    }
    return res.status(405).end();
  } catch (error) {
    if (error.code && !error.errno) return res.status(422).json({ error: error.code, detail: error.message });
    logger.error("Could not save the theme: %s", error.message);
    return res.status(500).json({ error: "write" });
  }
}

export default withAuth(requireEdit(handler));
