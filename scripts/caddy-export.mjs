// Run beside Caddy. Only the dedicated export directory is shared with SPDpage.
import { randomUUID } from "node:crypto";
import { closeSync, constants, fstatSync, openSync, readSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { get } from "node:http";
import { connect } from "node:net";
import { isAbsolute, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";

import { collectRoutes, exportStamp, MAX_BYTES, parseCaddy } from "../src/spdpage/server/caddy-routes.mjs";

const limit = 8 * 1024 * 1024;
const usage =
  "node scripts/caddy-export.mjs (--api http://127.0.0.1:2019 | --socket /path/to/socket | --input FILE_OR_DASH) (--check | --dir DIRECTORY [--watch]) [--probe-names]";
const invalid = () => new Error("invalid");
function options() {
  const { values: args } = parseArgs({
    options: {
      api: { type: "string" },
      socket: { type: "string" },
      input: { type: "string" },
      dir: { type: "string" },
      check: { type: "boolean" },
      watch: { type: "boolean" },
      "probe-names": { type: "boolean" },
    },
  });
  if (
    [args.api, args.socket, args.input].filter(Boolean).length !== 1 ||
    Boolean(args.check) === Boolean(args.dir) ||
    (args.watch && (args.check || args.input))
  )
    throw invalid();
  if (args.api) {
    const match = /^http:\/\/(127\.0\.0\.1|\[::1\]|localhost):(\d{1,5})\/?$/.exec(args.api);
    if (!match || Number(match[2]) < 1 || Number(match[2]) > 65535) throw invalid();
    args.endpoint = { hostname: match[1] === "[::1]" ? "::1" : "127.0.0.1", port: Number(match[2]) };
  } else if (args.socket) {
    if (!isAbsolute(args.socket)) throw invalid();
    args.endpoint = { socketPath: args.socket };
  }
  if (args.dir) {
    args.target = join(args.dir, "caddy.json");
    if (args.input && resolve(args.input) === resolve(args.target)) throw invalid();
  }
  return args;
}

function readFile(path, max) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || !stat.size || stat.size > max) throw invalid();
    const buffer = Buffer.alloc(stat.size + 1);
    const count = readSync(fd, buffer, 0, buffer.length, 0);
    if (count !== stat.size || fstatSync(fd).mtimeMs !== stat.mtimeMs) throw invalid();
    return JSON.parse(buffer.toString("utf8", 0, count));
  } finally {
    closeSync(fd);
  }
}

async function json(stream) {
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > limit) throw invalid();
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function servers(endpoint) {
  // One fixed GET. No proxy environment, credentials, redirect handling or writes to Caddy.
  return new Promise((accept, reject) => {
    const req = get(
      { ...endpoint, path: "/config/apps/http/servers/", agent: false, signal: AbortSignal.timeout(5000) },
      (res) => {
        if (res.statusCode !== 200) {
          res.destroy();
          reject(invalid());
          return;
        }
        json(res).then(accept, reject);
      },
    );
    req.once("error", reject);
  });
}

function previous(target, now) {
  let old;
  try {
    old = readFile(target, MAX_BYTES);
  } catch (error) {
    if (error.code === "ENOENT") return now;
    throw error;
  }
  // Refuse to replace an unrelated file, even on a failed scan.
  if (old?.spdpageExport?.version !== 1) throw invalid();
  try {
    return exportStamp(old.spdpageExport, now);
  } catch {
    return now;
  }
}

function publish(target, data) {
  const tmp = target + "." + randomUUID();
  try {
    writeFileSync(tmp, data, { flag: "wx", mode: 0o640 });
    renameSync(tmp, target);
  } finally {
    try {
      unlinkSync(tmp);
    } catch {
      /* Already renamed or never created. */
    }
  }
}

function reachable(dial) {
  const [host, port] = dial.split(":");
  return new Promise((resolve) => {
    const socket = connect({ host, port: Number(port) });
    const finish = (ok) => {
      clearTimeout(timer);
      socket.destroy();
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 1500);
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

async function probeNames(routes, targets) {
  const unique = [...new Set(targets.values())];
  const ready = new Set();
  for (let i = 0; i < unique.length; i += 12) {
    await Promise.all(
      unique.slice(i, i + 12).map(async (dial) => {
        if (await reachable(dial)) ready.add(dial);
      }),
    );
  }
  for (const route of routes) {
    if (ready.has(targets.get(route.host))) route.reachable = true;
  }
}

async function run(args) {
  const at = Date.now();
  const since = args.target ? previous(args.target, at) : at;
  try {
    const config = args.endpoint
      ? { apps: { http: { servers: await servers(args.endpoint) } } }
      : args.input === "-"
        ? await json(process.stdin)
        : readFile(args.input, limit);
    const targets = args["probe-names"] ? new Map() : null;
    const data = { spdpageExport: { version: 1, at, since }, ...collectRoutes(config, targets) };
    if (targets) await probeNames(data.routes, targets);
    const { applications } = parseCaddy(data);
    const result = JSON.stringify(data);
    if (Buffer.byteLength(result) > MAX_BYTES) throw invalid();
    if (args.check) {
      console.log(
        JSON.stringify({
          servers: Object.keys(config.apps.http.servers).length,
          domains: data.routes.length,
          applications: applications.length,
          withIP: applications.filter((app) => app.upstream).length,
          namedReady: applications.filter((app) => app.reachable).length,
          complete: data.complete,
        }),
      );
    } else publish(args.target, result);
  } catch {
    // A restart after a failed export starts a new continuous observation period.
    if (args.target) publish(args.target, JSON.stringify({ spdpageExport: { version: 1, unavailable: true } }));
    throw invalid();
  }
}

let args;
try {
  args = options();
} catch {
  console.error(usage);
  process.exitCode = 2;
}
if (args) {
  do {
    try {
      await run(args);
    } catch {
      console.error("Caddy export unavailable. Check the source, format and directory permissions.");
      if (!args.watch) process.exitCode = 1;
    }
    if (args.watch) await sleep(60000);
  } while (args.watch);
}
