import { requireEdit } from "spdpage/server/edit-access";
import { changeNotes, readNoteImage, readNotes } from "spdpage/server/notes";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

export const config = { api: { bodyParser: { sizeLimit: "5mb" } } };

const logger = createLogger("spdpage");

const change = requireEdit((req, res) => {
  try {
    return res.json(changeNotes(req.body));
  } catch (error) {
    if (error.code && !error.errno) return res.status(422).json({ error: error.code });
    logger.error("Could not save the notes: %s", error.message);
    return res.status(500).json({ error: "write" });
  }
});

function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET" && req.query.image !== undefined) {
    const image = readNoteImage(req.query.image);
    if (!image) return res.status(404).end();
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.setHeader("Content-Type", "image/jpeg");
    return res.send(image);
  }
  if (req.method === "GET") return res.json(readNotes());
  if (req.method === "POST") return change(req, res);
  return res.status(405).end();
}

export default withAuth(handler);
