import { requireEdit } from "spdpage/server/edit-access";
import { changeNotes, notebookSession, readNoteImage, readNotes } from "spdpage/server/notes";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

export const config = { api: { bodyParser: { sizeLimit: "5mb" } } };

const logger = createLogger("spdpage");

const change = requireEdit((req, res) => {
  try {
    return res.json(changeNotes(req.body, req.headers["x-spdnote-session"]));
  } catch (error) {
    if (error.code && !error.errno) return res.status(422).json({ error: error.code });
    logger.error("Could not save the notes: %s", error.message);
    return res.status(500).json({ error: "write" });
  }
});

function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET" && req.query.image !== undefined) {
    const image = readNoteImage(req.query.image, req.headers["x-spdnote-session"]);
    if (!image) return res.status(404).end();
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.setHeader("Content-Type", "image/jpeg");
    return res.send(image);
  }
  if (req.method === "GET") return res.json(readNotes(req.headers["x-spdnote-session"]));
  if (req.method === "POST") {
    if (["unlockBook", "lockBook", "touchBook"].includes(req.body?.action)) {
      if (req.headers["x-spdpage"] !== "1") return res.status(403).end();
      try {
        return res.json(notebookSession(req.body, req.headers["x-spdnote-session"]));
      } catch (error) {
        return res.status(422).json({ error: error.code ?? "write" });
      }
    }
    return change(req, res);
  }
  return res.status(405).end();
}

export default withAuth(handler);
