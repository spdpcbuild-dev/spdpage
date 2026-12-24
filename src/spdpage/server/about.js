// What the "About" page tells: the version, the machine and the container, read from the system itself.
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import os from "os";
import { join } from "path";

import { CONF_DIR } from "utils/config/config";

const read = (file) => {
  try {
    return readFileSync(file, "utf8").replaceAll("\0", "").trim();
  } catch {
    return "";
  }
};
// Boards often leave these fields filled in by the factory.
const real = (value) =>
  /^(|none|default string|to be filled.*|system (manufacturer|product name)|not specified)$/i.test(value) ? "" : value;

function machine() {
  const board = read("/proc/device-tree/model");
  if (board) return board;
  const maker = real(read("/sys/class/dmi/id/sys_vendor"));
  const model = real(read("/sys/class/dmi/id/product_name"));
  return [model.toLowerCase().startsWith(maker.toLowerCase()) ? "" : maker, model].filter(Boolean).join(" ");
}

function processor() {
  const cpus = os.cpus();
  const name = cpus[0]?.model?.replace(/\s+/g, " ").trim();
  return { name: name && name !== "unknown" ? name : "", threads: cpus.length };
}

// The first process of the container started when the container did.
function containerUptime() {
  const fields = read("/proc/1/stat").split(") ").at(-1).split(" ");
  const started = Number(fields[19]) / 100;
  const up = Number(read("/proc/uptime").split(" ")[0]);
  return started >= 0 && up > started ? Math.round(up - started) : Math.round(process.uptime());
}

function folderSize(folder, depth = 0) {
  if (depth > 6) return 0;
  try {
    return readdirSync(folder, { withFileTypes: true }).reduce((sum, entry) => {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) return sum + folderSize(path, depth + 1);
      return entry.isFile() ? sum + statSync(path).size : sum;
    }, 0);
  } catch {
    return 0;
  }
}

export function aboutMachine() {
  const inDocker = existsSync("/.dockerenv") || existsSync("/run/.containerenv");
  const distribution = read("/etc/os-release").match(/^PRETTY_NAME="?([^"\n]+)/m)?.[1] ?? "";
  return {
    hardware: { machine: machine(), processor: processor(), memory: os.totalmem(), architecture: os.arch() },
    system: { kernel: `${os.type()} ${os.release()}`, distribution, uptime: Math.round(os.uptime()) },
    environment: {
      container: inDocker,
      uptime: inDocker ? containerUptime() : Math.round(process.uptime()),
      memory: process.memoryUsage().rss,
      config: folderSize(CONF_DIR),
      node: process.version,
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      user: typeof process.getuid === "function" ? `${process.getuid()}:${process.getgid()}` : "",
    },
  };
}
