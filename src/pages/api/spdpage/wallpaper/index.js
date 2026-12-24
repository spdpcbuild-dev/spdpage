import { createHash } from "crypto";
import { join } from "path";

import getRawBody from "raw-body";

import { requireEdit } from "spdpage/server/edit-access";
import { download } from "spdpage/server/icons";
import { listUploads, WALLPAPER_DIR, writeAtomic } from "spdpage/server/store";
import { withAuth } from "utils/auth";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");
const MAX_FILES = 30;
const MAX_SIZE = 15 * 1024 * 1024;

export const config = { api: { bodyParser: false } };

// The type is read from the file itself, never from its name or the request.
export function imageType(buffer) {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpg";
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buffer.toString("latin1", 0, 4) === "RIFF" && buffer.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  let body;
  try {
    body = await getRawBody(req, { limit: MAX_SIZE });
    if (req.headers["content-type"]?.startsWith("application/json")) {
      const { url } = JSON.parse(body.toString("utf8"));
      if (!/^https?:\/\//.test(url)) return res.status(400).json({ error: "Use an http or https address" });
      body = (await download(url, MAX_SIZE)).body;
      if (body.length > MAX_SIZE) return res.status(413).json({ error: "The image is too large" });
    }
  } catch (error) {
    return res.status(error.statusCode === 413 ? 413 : 400).json({ error: "The image could not be received" });
  }
  const type = imageType(body);
  if (!type) return res.status(415).json({ error: "Use a JPG, PNG or WebP image" });
  const name = `${createHash("sha256").update(body).digest("hex").slice(0, 16)}.${type}`;
  const uploads = listUploads();
  if (!uploads.includes(name) && uploads.length >= MAX_FILES) return res.status(409).json({ error: "Too many images" });
  try {
    writeAtomic(join(WALLPAPER_DIR, name), body);
  } catch (error) {
    logger.error("Could not save the wallpaper: %s", error.message);
    return res.status(500).json({ error: "Could not write to the config folder" });
  }
  return res.status(201).json({ name, uploads: listUploads() });
}

export default withAuth(requireEdit(handler));
