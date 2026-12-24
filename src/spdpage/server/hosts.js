// CPU, memory, temperature, uptime and disks of several machines in one shape.
// Hosts come from config/hosts.yaml. Without that file they are read from the resources and glances
// entries already in widgets.yaml, so an existing Homepage setup shows them at once.
import { basename } from "path";

import cache from "memory-cache";
import si from "systeminformation";
import { stringify } from "yaml";

import { readRaw, writeFiles } from "spdpage/server/config-files";
import { fromBeszel, fromScrutiny } from "spdpage/server/smart";
import { parse, protect, unprotect } from "spdpage/server/yaml-text";
import { substituteEnvironmentVars } from "utils/config/config";
import { widgetsFromConfig } from "utils/config/widget-helpers";
import { loadYaml } from "utils/config/yaml";
import createLogger from "utils/logger";
import { httpProxy } from "utils/proxy/http";

const logger = createLogger("spdpage");
const GIB = 1024 ** 3;
const TIMEOUT = 8000;
export const MAX_HOSTS = 10;
const FRESH = 3000;

const number = (value) => (value !== null && value !== "" && Number.isFinite(Number(value)) ? Number(value) : null);
const list = (value) => (value === undefined || value === null || value === false ? [] : [value].flat());

function normalizeDisks(disks) {
  return list(disks)
    .map((disk) =>
      typeof disk === "string" ? { path: disk } : { path: disk?.path, name: disk?.name, group: disk?.group },
    )
    .filter((disk) => typeof disk.path === "string" && disk.path);
}

const diskName = (path) => (path === "/" ? "/" : basename(path) || path);

// "/mnt/disk1" and "DISK_1" are the same disk.
const plainName = (path) =>
  diskName(path)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

function deriveHosts(widgets) {
  const hosts = [];
  let local;
  widgets.forEach(({ type, options }) => {
    if (type === "resources") {
      if (!local) {
        local = { name: "", type: "local", disks: [] };
        hosts.push(local);
      }
      if (options.cpu || options.memory || !local.name) local.name = options.label ?? local.name;
      const disks = list(options.disk);
      // A label over a single disk is its name; over several disks it names the group.
      disks.forEach((path) =>
        local.disks.push({
          path,
          name: disks.length === 1 && options.label && !options.cpu ? options.label : undefined,
          group: disks.length > 1 && options.label && !options.cpu && !options.memory ? options.label : undefined,
        }),
      );
    }
    if (type === "glances" && options.url) {
      hosts.push({
        name: options.label ?? "Glances",
        type: "glances",
        url: options.url,
        username: options.username,
        password: options.password,
        version: options.version ?? 3, // what Homepage's own widget assumes
        sensor: options.cpuSensorLabel,
        disks: normalizeDisks(options.disk),
      });
    }
  });
  return hosts;
}

export async function hostConfigs() {
  const raw = readRaw("hosts.yaml");
  if (raw.trim()) {
    const parsed = loadYaml(substituteEnvironmentVars(raw));
    const configured = list(parsed)
      .filter((item) => item && typeof item === "object")
      .map((item) => {
        const [name, options] = Object.entries(item)[0] ?? ["", {}];
        return { name, ...options, type: options?.type ?? "local", disks: normalizeDisks(options?.disks) };
      });
    // Files written before groups were kept: take the labels over from widgets.yaml.
    if (!raw.includes("group:")) {
      const labels = new Map(
        deriveHosts(await widgetsFromConfig())
          .filter((host) => host.type === "local")
          .flatMap((host) => host.disks.map((disk) => [disk.path, disk.group])),
      );
      configured
        .filter((host) => host.type === "local")
        .forEach((host) => host.disks.forEach((disk) => Object.assign(disk, { group: labels.get(disk.path) })));
    }
    return configured;
  }
  return deriveHosts(await widgetsFromConfig());
}

// The first edit turns the derived hosts into a hosts.yaml. Variables stay variables.
export async function importHosts() {
  if (readRaw("hosts.yaml").trim()) return;
  const widgets = list(parse(protect(readRaw("widgets.yaml"))).toJS()).map((item) => {
    const [type, options] = Object.entries(item ?? {})[0] ?? [];
    return { type, options: options ?? {} };
  });
  const entries = deriveHosts(widgets).map(({ name, disks, ...options }) => ({
    [name || "Server"]: {
      ...Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined)),
      ...(disks.length ? { disks: disks.map((disk) => (disk.name || disk.group ? disk : disk.path)) } : {}),
    },
  }));
  if (entries.length)
    writeFiles({ "hosts.yaml": unprotect(stringify(JSON.parse(JSON.stringify(entries)), { lineWidth: 0 })) });
}

async function getJson(url, options = {}) {
  let timer;
  const timeout = new Promise((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT);
  });
  try {
    const [status, , data] = await Promise.race([httpProxy(url, { method: "GET", ...options }), timeout]);
    // httpProxy turns a failed connection into its own answer with status 500.
    if (data?.error?.rawError) throw new Error(data.error.message);
    if (status === 204) return null;
    if (status !== 200) {
      const error = new Error(`HTTP ${status}`);
      error.status = status;
      throw error;
    }
    return JSON.parse(Buffer.from(data).toString());
  } finally {
    clearTimeout(timer);
  }
}

function chooseDisks(available, wanted) {
  if (!wanted.length) return available;
  return wanted.map(({ path, name, group }) => {
    // Beszel and Glances often know a disk by the last part of its path only.
    const last = plainName(path);
    const found =
      available.find((disk) => disk.path === path || disk.name === path) ??
      available.find((disk) => path !== "/" && plainName(disk.path) === last);
    return found
      ? { ...found, name: name ?? diskName(path), group }
      : { path, name: name ?? diskName(path), group, used: null, total: null, missing: true };
  });
}

async function readLocal(host) {
  const [load, memory, temperature, sizes] = await Promise.all([
    si.currentLoad(),
    si.mem(),
    si.cpuTemperature().catch(() => ({})),
    si.fsSize(),
  ]);
  const available = sizes.map((disk) => ({
    path: disk.mount,
    name: diskName(disk.mount),
    used: disk.size - (disk.available ?? disk.size - disk.used),
    total: disk.size,
  }));
  return {
    cpu: load.currentLoad,
    load: load.avgLoad,
    memoryUsed: memory.total - memory.available,
    memoryTotal: memory.total,
    temperature: number(temperature.main),
    uptime: si.time().uptime,
    disks: chooseDisks(available, host.disks.length ? host.disks : [{ path: "/" }]),
  };
}

function glancesUptime(value) {
  if (typeof value === "number") return value;
  const match = String(value ?? "").match(/^(?:(\d+) days?, )?(\d+):(\d+):(\d+)/);
  if (!match) return null;
  const [days, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  return days * 86400 + hours * 3600 + minutes * 60 + seconds;
}

const sensorNames = ["cpu_thermal", "Core", "Tctl", "Temperature", "Package", "k10temp"];

export async function readGlances(host, brief = false) {
  const version = Number.parseInt(host.version, 10) || 4;
  const headers = { "Accept-Encoding": "application/json" };
  if (host.username && host.password) {
    headers.Authorization = `Basic ${Buffer.from(`${host.username}:${host.password}`).toString("base64")}`;
  }
  const base = `${String(host.url).replace(/\/+$/, "")}/api/${version}`;
  const get = async (name) => {
    const data = await getJson(`${base}/${name}`, { headers });
    return data?.data ?? data;
  };
  const optional = (name) => get(name).catch(() => null);
  const [cpu, load, memory, fs, sensors, uptime] = await Promise.all([
    get("cpu"),
    brief ? null : optional("load"),
    get("mem"),
    brief ? null : optional("fs"),
    optional("sensors"),
    brief ? null : optional("uptime"),
  ]);
  const names = [host.sensor, ...sensorNames].filter(Boolean);
  const temperatures = list(sensors)
    .filter((sensor) => sensor?.type === "temperature_core" && names.some((name) => sensor.label?.startsWith(name)))
    .map((sensor) => number(sensor.value))
    .filter((value) => value !== null);
  const available = list(fs)
    .filter((disk) => disk?.mnt_point && disk.size > 0)
    .map((disk) => ({
      path: disk.mnt_point,
      name: diskName(disk.mnt_point),
      used: disk.size - (disk.free ?? disk.size - disk.used),
      total: disk.size,
    }));
  return {
    cpu: number(cpu?.total),
    load: number(load?.min1),
    memoryUsed: number(memory?.total - (memory?.available ?? memory?.free)),
    memoryTotal: number(memory?.total),
    temperature: temperatures.length ? Math.max(...temperatures) : null,
    uptime: glancesUptime(uptime),
    disks: chooseDisks(available, host.disks),
    knownDisks: available.map((disk) => disk.path),
  };
}

// Signs in once and finds the machine. Used for the readings and for the health of the drives.
export async function beszelSystem(host) {
  const base = String(host.url).replace(/\/+$/, "");
  const tokenKey = `spdpage-beszel|${base}|${host.username}`;
  const login = async () => {
    const path = Number(host.version) === 1 ? "admins" : "collections/_superusers";
    const body = JSON.stringify({ identity: host.username, password: host.password });
    const options = { method: "POST", body, headers: { "Content-Type": "application/json" } };
    let answer;
    try {
      answer = await getJson(`${base}/api/${path}/auth-with-password`, options);
    } catch (error) {
      if (![400, 403, 404].includes(error.status)) throw error;
      // An ordinary Beszel account sees the systems shared with it, so an administrator is not needed.
      answer = await getJson(`${base}/api/collections/users/auth-with-password`, options);
    }
    cache.put(tokenKey, answer.token, 30 * 60 * 1000);
    return answer.token;
  };
  let token = cache.get(tokenKey) ?? (await login());
  const get = async (path, retry = true) => {
    try {
      return await getJson(`${base}/api/collections/${path}`, { headers: { Authorization: token } });
    } catch (error) {
      if (!retry || ![401, 403].includes(error.status)) throw error;
      token = await login();
      return get(path, false);
    }
  };
  const { items = [] } = await get("systems/records?perPage=500&skipTotal=1");
  const wanted = String(host.system ?? host.name).toLowerCase();
  const system =
    items.find((item) => item.id === host.system) ?? items.find((item) => item.name?.toLowerCase() === wanted);
  if (!system) throw new Error("system not found");
  // Live readings go only to the ordinary accounts a system is shared with, never to a superuser.
  // Beszel creates both with the same e-mail and password, so the same login usually opens either.
  const subscribe = async (clientId, subscriptions) => {
    let member = null;
    try {
      const body = JSON.stringify({ identity: host.username, password: host.password });
      const options = { method: "POST", body, headers: { "Content-Type": "application/json" } };
      member = (await getJson(`${base}/api/collections/users/auth-with-password`, options)).token;
    } catch (error) {
      if (![400, 403, 404].includes(error.status)) throw error;
    }
    try {
      await getJson(`${base}/api/realtime`, {
        method: "POST",
        body: JSON.stringify({ clientId, subscriptions }),
        headers: { "Content-Type": "application/json", Authorization: member ?? token },
      });
    } catch (error) {
      throw [400, 401, 403, 404].includes(error.status) ? new Error("no access") : error;
    }
    return Boolean(member);
  };
  return { base, get, system, subscribe };
}

async function readBeszel(host) {
  const { get, system } = await beszelSystem(host);
  if (system.status !== "up") return { online: false, reason: "down", disks: chooseDisks([], host.disks) };
  const filter = encodeURIComponent(`system="${system.id}" && type="1m"`);
  const stats = (await get(`system_stats/records?perPage=1&skipTotal=1&sort=-created&filter=${filter}`)).items?.[0]
    ?.stats;
  const info = system.info ?? {};
  const [total, used] = stats?.mem ?? [];
  const available = stats
    ? [
        { path: "/", name: "/", used: stats.du * GIB, total: stats.d * GIB },
        ...Object.entries(stats.efs ?? {}).map(([name, disk]) => ({
          path: name,
          name,
          used: disk.du * GIB,
          total: disk.d * GIB,
        })),
      ]
    : [];
  return {
    cpu: number(stats?.cpu ?? info.cpu),
    load: number(stats?.la?.[0] ?? info.la?.[0]),
    memoryUsed: number(used ?? stats?.mu * GIB),
    memoryTotal: number(total ?? stats?.m * GIB),
    temperature: number(info.dt),
    uptime: number(info.u),
    disks: chooseDisks(available, host.disks),
    knownDisks: available.map((disk) => disk.path),
  };
}

// What to tell the page. The full reason goes to the log only: it can hold an address.
function reasonOf(error, host) {
  const message = String(error?.message ?? error);
  if (message === "missing url") return "url";
  if (message === "system not found") return "system";
  if (message === "timeout") return "timeout";
  if ([400, 401, 403].includes(error?.status)) return "login";
  if (error?.status || error instanceof SyntaxError) return host.type === "beszel" ? "notBeszel" : "notGlances";
  return "unreachable";
}

const SMART_FRESH = 5 * 60 * 1000;

// Drives change slowly, so they are asked for every five minutes. Trouble here never hides the host itself.
async function readSmart(host, all) {
  const source = host.type === "beszel" ? (host.smart === "hide" ? null : "beszel") : host.smart;
  if (!["beszel", "scrutiny"].includes(source)) return undefined;
  const hub = host.type === "beszel" ? host : all.find((item) => item.type === "beszel");
  const system = host.type === "beszel" ? host.system : (host.smartSystem ?? (source === "beszel" ? host.name : ""));
  const key = `spdpage-smart|${source}|${source === "beszel" ? hub?.url : host.smartUrl}|${system ?? host.name}`;
  const known = cache.get(key);
  if (known) return known;
  let result;
  try {
    if (source === "scrutiny") {
      if (!/^https?:\/\//.test(host.smartUrl ?? "")) throw new Error("missing url");
      const answer = await getJson(`${String(host.smartUrl).replace(/\/+$/, "")}/api/summary`);
      result = { drives: fromScrutiny(answer, system) };
    } else {
      if (!hub) throw new Error("no hub");
      const { get, system: found } = await beszelSystem({ ...hub, name: host.name, system });
      const filter = encodeURIComponent(`system="${found.id}"`);
      const records = await get(`smart_devices/records?perPage=100&skipTotal=1&filter=${filter}`);
      result = { drives: fromBeszel(records.items ?? []) };
    }
    if (!result.drives.length) result.problem = "none";
  } catch (error) {
    logger.error("Drives of %s: %s", host.name, error?.message ?? error);
    const reasons = { "no hub": "noHub", "system not found": "system" };
    result = { drives: [], problem: reasons[error?.message] ?? (error?.status === 404 ? "none" : "failed") };
  }
  cache.put(key, result, result.problem ? 30_000 : SMART_FRESH);
  return result;
}

const readers = { local: readLocal, glances: readGlances, beszel: readBeszel };

async function readHost(host, index, all) {
  const base = {
    id: index,
    name: String(host.name || ""),
    folded: host.folded === true,
    warnTemperature: number(host.warnTemperature ?? null) ?? 90,
    warnDisk: number(host.warnDisk ?? null) ?? 85,
  };
  try {
    if (!readers[host.type]) throw new Error("unknown type");
    if (host.type !== "local" && !/^https?:\/\//.test(host.url ?? "")) throw new Error("missing url");
    const [reading, smart] = await Promise.all([readers[host.type](host), readSmart(host, all)]);
    return { online: true, ...reading, ...(smart ? { smart } : {}), ...base };
  } catch (error) {
    logger.error("Host %s: %s", base.name || index, error?.message ?? error);
    return { ...base, online: false, reason: reasonOf(error, host), disks: [] };
  }
}

let running = null;

// Several open pages share one reading.
export async function readHosts() {
  const cached = cache.get("spdpage-hosts");
  if (cached) return cached;
  if (!running) {
    running = (async () => {
      try {
        const result = await Promise.all((await hostConfigs()).slice(0, MAX_HOSTS).map(readHost));
        cache.put("spdpage-hosts", result, FRESH);
        return result;
      } finally {
        running = null;
      }
    })();
  }
  return running;
}

export const forgetHosts = () => cache.del("spdpage-hosts");
