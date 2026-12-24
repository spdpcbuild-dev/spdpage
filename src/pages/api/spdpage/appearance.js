import { accessState, requireEdit } from "spdpage/server/edit-access";
import { listUploads, readAppearance, saveAppearance } from "spdpage/server/store";
import { withAuth } from "utils/auth";
import { getSettings } from "utils/config/config";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

const save = requireEdit(async (req, res) => {
  try {
    return res.json({ appearance: saveAppearance(req.body, getSettings()), uploads: listUploads() });
  } catch (error) {
    logger.error("Could not save the appearance: %s", error.message);
    return res.status(500).json({ error: "Could not write to the config folder" });
  }
});

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.json({ ...readAppearance(getSettings()), access: accessState(req) });
  if (req.method === "PUT") return save(req, res);
  return res.status(405).end();
}

export default withAuth(handler);
