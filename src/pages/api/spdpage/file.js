import { close, editable, open, revision, writeFiles } from "spdpage/server/config-files";
import { requireEdit } from "spdpage/server/edit-access";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

export const config = { api: { bodyParser: { sizeLimit: "2mb" } } };

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const { name } = req.query;
  if (!editable.includes(name)) return res.status(404).json({ error: "shape" });
  const current = open(name);
  if (req.method === "GET") return res.json({ text: current.text, revision: revision([name]) });
  if (req.method !== "PUT") return res.status(405).end();
  if (typeof req.body?.text !== "string") return res.status(422).json({ error: "shape" });
  if (req.body.revision !== revision([name])) return res.status(409).json({ error: "changed" });
  let content;
  try {
    content = close(name, req.body.text, current.secrets);
  } catch (error) {
    return res.status(422).json({ error: error.code ?? "yaml", detail: error.message });
  }
  try {
    writeFiles({ [name]: content });
  } catch (error) {
    logger.error("Could not write %s: %s", name, error.message);
    return res.status(500).json({ error: "write" });
  }
  return res.json({ text: open(name).text, revision: revision([name]) });
}

export default withAuth(requireEdit(handler));
