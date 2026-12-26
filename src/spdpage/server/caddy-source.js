// Adapted Caddy JSON, not the administrative API. Only the operator can select the mounted source.
// An adapter returns exact DNS names, origin URLs and unambiguous upstreams; it never exposes raw configuration.
import { closeSync, constants, fstatSync, openSync, readSync } from "fs";

import { MAX_BYTES, parseCaddy } from "./caddy-routes.mjs";

export { parseCaddy };
const invalid = () => new Error("invalidSource");

export function sourceConfigured() {
  return Boolean(process.env.SPDPAGE_CADDY_CONFIG);
}

export function readCaddy() {
  if (!sourceConfigured()) throw new Error("noSource");
  let fd;
  try {
    fd = openSync(process.env.SPDPAGE_CADDY_CONFIG, constants.O_RDONLY | constants.O_NONBLOCK);
    const stat = fstatSync(fd);
    if (!stat.isFile() || !stat.size || stat.size > MAX_BYTES) throw invalid();
    const buffer = Buffer.alloc(stat.size + 1);
    const bytes = readSync(fd, buffer, 0, buffer.length, 0);
    if (bytes !== stat.size || fstatSync(fd).mtimeMs !== stat.mtimeMs) throw invalid();
    return parseCaddy(JSON.parse(buffer.subarray(0, bytes).toString("utf8")));
  } catch (error) {
    // Never return the path, a JSON parsing excerpt, headers or credentials from the proxy configuration.
    throw new Error(["emptySource", "staleSource"].includes(error.message) ? error.message : "invalidSource");
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}
