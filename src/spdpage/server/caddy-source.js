// Adapted Caddy JSON, not the administrative API. Only the operator can select the mounted source.
// An adapter returns exact DNS names, origin URLs and unambiguous upstreams; it never exposes raw configuration.
import { closeSync, constants, fstatSync, openSync, readSync } from "fs";

import { MAX_BYTES, parseCaddy } from "./caddy-routes.mjs";

export { parseCaddy };
export const sourceErrors = [
  "noSource",
  "sourceFormat",
  "emptySource",
  "staleSource",
  "sourceDenied",
  "sourceMount",
  "sourceSize",
  "sourceChanged",
];

export function sourceConfigured() {
  return Boolean(process.env.SPDPAGE_CADDY_CONFIG);
}

export function readCaddy() {
  if (!sourceConfigured()) throw new Error("noSource");
  let fd;
  try {
    fd = openSync(process.env.SPDPAGE_CADDY_CONFIG, constants.O_RDONLY | constants.O_NONBLOCK);
    const stat = fstatSync(fd);
    // A single-file bind mount can keep the unlinked inode after an atomic replacement.
    if (!stat.isFile() || stat.nlink === 0) throw new Error("sourceMount");
    if (!stat.size) throw new Error("emptySource");
    if (stat.size > MAX_BYTES) throw new Error("sourceSize");
    const buffer = Buffer.alloc(stat.size + 1);
    const bytes = readSync(fd, buffer, 0, buffer.length, 0);
    const after = fstatSync(fd);
    if (after.nlink === 0) throw new Error("sourceMount");
    if (bytes !== stat.size || after.size !== stat.size || after.mtimeMs !== stat.mtimeMs)
      throw new Error("sourceChanged");
    return parseCaddy(JSON.parse(buffer.subarray(0, bytes).toString("utf8")));
  } catch (error) {
    // Never return the path, a JSON parsing excerpt, headers or credentials from the proxy configuration.
    if (["EACCES", "EPERM"].includes(error.code)) throw new Error("sourceDenied");
    if (["ENOENT", "ENOTDIR", "EISDIR", "ESTALE"].includes(error.code)) throw new Error("sourceMount");
    throw new Error(sourceErrors.includes(error.message) ? error.message : "sourceFormat");
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}
