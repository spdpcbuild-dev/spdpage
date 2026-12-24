import { existsSync, readFileSync } from "fs";
import { join } from "path";

import { idPattern } from "spdpage/defaults";
import { CUSTOM_THEME_DIR } from "spdpage/server/store";
import { withAuth } from "utils/auth";

const types = {
  css: "text/css; charset=utf-8",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  woff2: "font/woff2",
};

async function handler(req, res) {
  const [id, ...rest] = [req.query.path].flat();
  const inFolder = rest.length === 2 && rest[0] === "icons";
  const name = rest.at(-1) ?? "";
  if (!idPattern.test(id ?? "") || !(rest.length === 1 || inFolder) || !/^[\w-]+\.[a-z0-9]+$/.test(name)) {
    return res.status(404).end();
  }
  const type = types[name.split(".")[1]];
  const file = join(CUSTOM_THEME_DIR, id, ...rest);
  if (!type || !existsSync(file)) return res.status(404).end();
  res.setHeader("Content-Type", type);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-cache");
  // An SVG opened on its own could run scripts; as an image or mask it cannot.
  res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  return res.send(readFileSync(file));
}

export default withAuth(handler);
