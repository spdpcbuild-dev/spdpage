import { existsSync, readFileSync, unlinkSync } from "fs";
import { join } from "path";

import { requireEdit } from "spdpage/server/edit-access";
import { listUploads, uploadPattern, WALLPAPER_DIR } from "spdpage/server/store";
import { withAuth } from "utils/auth";

const types = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

const remove = requireEdit(async (req, res) => {
  unlinkSync(join(WALLPAPER_DIR, req.query.name));
  return res.json({ uploads: listUploads() });
});

async function handler(req, res) {
  const { name } = req.query;
  if (typeof name !== "string" || !uploadPattern.test(name)) return res.status(404).end();
  const file = join(WALLPAPER_DIR, name);
  if (!existsSync(file)) return res.status(404).end();
  if (req.method === "DELETE") return remove(req, res);
  if (req.method !== "GET") return res.status(405).end();
  res.setHeader("Content-Type", types[name.split(".")[1]]);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, max-age=31536000, immutable");
  return res.send(readFileSync(file));
}

export default withAuth(handler);
