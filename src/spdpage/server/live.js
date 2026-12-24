// The last minutes of one host, second by second, only while someone looks at its live chart.
// Beszel sends its readings by itself over an open connection; the other sources are asked again and again.
import { request as httpRequest } from "http";
import { request as httpsRequest } from "https";

import si from "systeminformation";

import { beszelSystem, hostConfigs, readGlances } from "spdpage/server/hosts";
import { shared } from "spdpage/server/shared";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");
const POINTS = 60; // on a chart: the last minute at 1 s, the last ten minutes at 10 s
const LONGEST = POINTS * 10_000;
const IDLE = 25_000; // stops this long after the last look
const RETRY = 5000;

const sessions = () => shared("live", () => new Map());
const number = (value) =>
  value === null || value === undefined || !Number.isFinite(Number(value)) ? null : Number(value);
const share = (used, total) => (total > 0 ? (used / total) * 100 : null);

function fromBeszel({ stats, info } = {}) {
  const [total, used] = stats?.mem ?? [];
  return [
    number(stats?.cpu ?? info?.cpu),
    share(number(used ?? stats?.mu), number(total ?? stats?.m)),
    number(info?.dt),
    number(stats?.la?.[0] ?? info?.la?.[0]),
  ];
}

const askers = {
  async local() {
    const [load, memory, heat] = await Promise.all([si.currentLoad(), si.mem(), si.cpuTemperature().catch(() => ({}))]);
    return [
      number(load.currentLoad),
      share(memory.total - memory.available, memory.total),
      number(heat.main),
      number(load.avgLoad),
    ];
  },
  async glances(host) {
    const reading = await readGlances({ ...host, disks: [] }, true);
    return [reading.cpu, share(reading.memoryUsed, reading.memoryTotal), reading.temperature, null];
  },
};

// Server-sent events: blocks of "event:" and "data:" lines with an empty line after each.
export function eventReader(onEvent) {
  let rest = "";
  return (chunk) => {
    const blocks = (rest + chunk).split(/\r?\n\r?\n/);
    rest = blocks.pop();
    if (rest.length > 5_000_000) rest = "";
    blocks.forEach((block) => {
      const lines = block.split(/\r?\n/);
      const all = (field) =>
        lines.filter((line) => line.startsWith(`${field}:`)).map((line) => line.slice(field.length + 1).trim());
      onEvent(all("event")[0] ?? "", all("data").join("\n"));
    });
  };
}

async function listen(host, session, add) {
  const { base, system, subscribe } = await beszelSystem(host);
  if (session.closed) return;
  const url = new URL(`${base}/api/realtime`);
  const secure = url.protocol === "https:";
  const send = secure ? httpsRequest : httpRequest;
  const options = secure ? { rejectUnauthorized: false } : {}; // home servers often have their own certificates
  await new Promise((resolve, reject) => {
    const connection = send(url, { ...options, headers: { Accept: "text/event-stream" } }, (response) => {
      if (response.statusCode !== 200) {
        connection.destroy();
        reject(new Error(`HTTP ${response.statusCode}`));
        return;
      }
      response.setEncoding("utf8");
      response.on(
        "data",
        eventReader((name, data) => {
          if (name === "PB_CONNECT") {
            const topic = `rt_metrics?options=${encodeURIComponent(JSON.stringify({ query: { system: system.id } }))}`;
            subscribe(JSON.parse(data).clientId, [topic])
              .then((member) => (session.member = member))
              .catch((error) => {
                reject(error); // before the closing itself is reported as the reason
                connection.destroy();
              });
          } else if (name.startsWith("rt_metrics")) add(fromBeszel(JSON.parse(data)));
        }),
      );
      response.on("end", resolve);
      response.on("error", reject);
    });
    connection.on("error", reject);
    connection.on("close", resolve);
    session.stop = () => connection.destroy();
    connection.end();
  });
}

function start(host, session) {
  const add = (reading) => {
    const now = Date.now();
    session.points.push([now, ...reading]);
    while (session.points[0][0] < now - LONGEST - 15_000) session.points.shift();
    session.problem = null;
  };
  const failed = (error) => {
    if (session.closed) return;
    if (!session.problem) logger.error("Live readings of %s: %s", host.name, error?.message ?? error);
    session.problem = error?.message === "no access" ? "access" : "failed";
  };
  const wait = (time) => new Promise((resolve) => (session.timer = setTimeout(resolve, time)));
  (async () => {
    while (!session.closed) {
      const began = Date.now();
      try {
        if (host.type === "beszel") {
          await listen(host, session, add);
          if (!session.closed) await wait(RETRY); // the hub was restarted, or it closed the connection
        } else {
          add(await askers[host.type](host));
          await wait(Math.max(200, session.every - (Date.now() - began)));
        }
      } catch (error) {
        failed(error);
        await wait(RETRY);
      }
    }
  })();
}

function closeIdle() {
  sessions().forEach((session, key) => {
    if (Date.now() - session.seen < IDLE) return;
    session.closed = true;
    clearTimeout(session.timer);
    session.stop?.();
    sessions().delete(key);
  });
}

// One point for every step, the average of what was measured in it. The step still running is left out.
export function average(points, step, now = Date.now()) {
  const groups = new Map();
  points.forEach(([time, ...values]) => {
    const slot = Math.floor(time / step) * step;
    if (slot + step > now || slot < now - POINTS * step) return;
    groups.set(slot, [...(groups.get(slot) ?? []), values]);
  });
  return [...groups].map(([slot, rows]) => [
    slot,
    ...rows[0].map((_, index) => {
      const measured = rows.map((row) => row[index]).filter((value) => value !== null);
      if (!measured.length) return null;
      return Math.round((measured.reduce((sum, value) => sum + value, 0) / measured.length) * 10) / 10;
    }),
  ]);
}

export async function livePoints(name, seconds) {
  const step = Math.min(10, Math.max(1, Math.round(Number(seconds)) || 2)) * 1000;
  let session = sessions().get(name);
  if (!session) {
    const host = (await hostConfigs()).find((item) => String(item.name || "") === name);
    if (!host || !(host.type === "beszel" || askers[host.type])) return null;
    session = sessions().get(name) ?? {
      points: [],
      problem: null,
      every: step,
      seen: Date.now(),
      started: Date.now(),
      fresh: true,
    };
    if (session.fresh) {
      session.fresh = false;
      sessions().set(name, session);
      start(host, session);
      shared("liveSweep", () => setInterval(closeIdle, 5000).unref());
    }
  }
  session.seen = Date.now();
  session.every = step;
  const silent = !session.points.length && Date.now() - session.started > 15_000;
  return {
    step,
    last: session.points.at(-1),
    window: POINTS * step,
    problem: session.problem ?? (silent ? (session.member === false ? "access" : "silent") : null),
    points: average(session.points, step),
  };
}

// The usual readings with what changes quickly taken from the live ones. Hosts whose live chart is open get its
// points in the same answer, so the numbers and the chart always show the same moment.
export async function withLive(hosts, seconds, charts = []) {
  return Promise.all(
    hosts.map(async (reading) => {
      const wanted = charts.includes(reading.name);
      if (!reading.online && !wanted) return reading;
      const live = await livePoints(reading.name, seconds).catch(() => null);
      const { step, window, points, problem } = live ?? { problem: "failed" };
      const host = wanted ? { ...reading, live: { step, window, points, problem } } : reading;
      if (!host.online) return host;
      if (!live?.last || Date.now() - live.last[0] > 15_000) return host;
      const [, cpu, memory, temperature, load] = live.points.at(-1) ?? live.last;
      return {
        ...host,
        cpu: cpu ?? host.cpu,
        memoryUsed: memory === null || !host.memoryTotal ? host.memoryUsed : (memory / 100) * host.memoryTotal,
        temperature: temperature ?? host.temperature,
        load: load ?? host.load,
      };
    }),
  );
}

// After a change of the hosts the old connections are of no use.
export function forgetLive() {
  sessions().forEach((session) => {
    session.seen = 0;
  });
  closeIdle();
}
