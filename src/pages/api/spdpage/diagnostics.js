import { readFile } from "fs/promises";
import { join } from "path";

import { listBackups } from "spdpage/server/auto-backup";
import { requireEdit } from "spdpage/server/edit-access";
import { parse, protect } from "spdpage/server/yaml-text";
import { withAuth } from "utils/auth";
import { CONF_DIR } from "utils/config/config";

const files = ["settings.yaml", "services.yaml", "bookmarks.yaml", "widgets.yaml", "hosts.yaml"];

async function check(name) {
  try {
    parse(protect(await readFile(join(CONF_DIR, name), "utf8")));
    return 0;
  } catch (error) {
    // An optional file can be absent. Never return parser messages or paths.
    return error.code === "ENOENT" ? 0 : 1;
  }
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).end();
  const errors = await Promise.all(files.map(check));
  return res.json({
    version: process.env.SPDPAGE_VERSION,
    arch: process.arch,
    uptimeSeconds: Math.floor(process.uptime()),
    memoryMiB: Math.round(process.memoryUsage().rss / 1048576),
    yamlErrors: errors.reduce((sum, count) => sum + count, 0),
    lastBackup: listBackups().reduce((latest, file) => Math.max(latest, file.time), 0),
  });
}

export default withAuth(requireEdit(handler));
