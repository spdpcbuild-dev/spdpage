import { existsSync, readFileSync } from "fs";
import { join } from "path";

import { packIcon, SITE_ICON_DIR, siteIconPattern } from "spdpage/server/icons";
import { withAuth } from "utils/auth";

const types = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  ico: "image/x-icon",
  svg: "image/svg+xml",
};

async function handler(req, res) {
  const { name } = req.query;
  if (req.method !== "GET" || typeof name !== "string") return res.status(405).end();
  let data;
  let type = "webp";
  const pack = name.match(/^([\w.+-]+?)(\.mask)?\.webp$/);
  if (siteIconPattern.test(name)) {
    type = name.split(".")[1];
    const file = join(SITE_ICON_DIR, name);
    if (existsSync(file)) data = readFileSync(file);
  } else if (pack) data = packIcon(pack[1], Boolean(pack[2]));
  if (!data) return res.status(404).end();
  res.setHeader("Content-Type", types[type]);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, max-age=2592000");
  // An SVG opened on its own could run scripts; as an image it cannot.
  res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  return res.send(data);
}

export default withAuth(handler);
