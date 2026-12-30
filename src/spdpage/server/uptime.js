// Whether the applications with a widget answer: asked at a chosen interval, also when no page is open.
// The last answers stay in memory; sums of hours and breaks are kept in config/spdpage/uptime.json.
import { join } from "path";
import { performance } from "perf_hooks";

import { http, https } from "follow-redirects";
import { promise as ping } from "ping";

import { shared } from "spdpage/server/shared";
import { DATA_DIR, readChoices, readJson, writeAtomic } from "spdpage/server/store";
import { tilesWithWidgets } from "spdpage/server/tiles";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");
const FILE = join(DATA_DIR, "uptime.json");
const TICK = 5000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const KEEP = 7 * DAY;
const KEEP_BREAKS = 30 * DAY;
const BEATS = 60;
export const [DOWN, UP, RETRY, UNKNOWN] = [0, 1, 2, 3];

const state = () =>
  shared("uptime", () => {
    const saved = readJson(FILE)?.tiles;
    const tiles = saved && typeof saved === "object" ? saved : {};
    Object.values(tiles).forEach((tile) => {
      tile.beats = [];
      tile.hours = Array.isArray(tile.hours) ? tile.hours : [];
      tile.breaks = Array.isArray(tile.breaks) ? tile.breaks : [];
    });
    return { tiles, targets: new Map(), listed: 0, saved: 0, timer: null };
  });

export const keyOf = (group, name) => JSON.stringify([group, name]);

const unresolved = ["ENOTFOUND", "EAI_AGAIN", "EAI_NONAME"];

// Only the first line of the answer counts, so what follows is not waited for.
function knock(address, method, limit) {
  return new Promise((resolve) => {
    const secure = address.startsWith("https:");
    let sent;
    const end = (result) => {
      clearTimeout(timer);
      sent?.destroy();
      resolve(result);
    };
    const timer = setTimeout(() => end({ up: false }), limit);
    try {
      sent = (secure ? https : http).request(
        address,
        { method, headers: { "User-Agent": "SPDpage" }, ...(secure && { rejectUnauthorized: false }) },
        ({ statusCode }) => end({ up: statusCode <= 403 }),
      );
      sent.on("error", ({ code }) => end({ up: unresolved.includes(code) ? null : false }));
      sent.end();
    } catch {
      end({ up: null });
    }
  });
}

async function probe(name, limit) {
  let host = name;
  try {
    host = new URL(name).hostname || name;
  } catch {
    // a plain name or address
  }
  const { alive } = await ping.probe(host, { timeout: Math.ceil(limit / 1000) });
  return { up: alive };
}

// An address that this container does not know says nothing about the application; then the next one is tried.
export async function ask(targets, limit) {
  for (const { kind, address } of targets) {
    const start = performance.now();
    let answer = kind === "ping" ? await probe(address, limit) : await knock(address, "HEAD", limit);
    // Some applications refuse HEAD.
    if (kind !== "ping" && answer.up === false && performance.now() - start < limit)
      answer = await knock(address, "GET", limit);
    if (answer.up !== null) return { up: answer.up, ms: answer.up ? Math.round(performance.now() - start) : null };
  }
  return { up: null, ms: null };
}

const web = /^https?:\/\/[^/]/i;
export function targetsOf({ siteMonitor, ping: pinged, href, widgets = [] }) {
  if (siteMonitor) return [{ kind: "web", address: siteMonitor }];
  if (pinged) return [{ kind: "ping", address: pinged }];
  return [...new Set([href, ...widgets.map(({ url }) => url)])]
    .filter((address) => web.test(address ?? ""))
    .map((address) => ({ kind: "web", address }));
}

// One answer. A failure is only "trying again" until the chosen number of tries is used up.
export function note(tile, { up, ms }, retries, now) {
  let beat = UNKNOWN;
  if (up) {
    beat = UP;
    tile.tries = 0;
    if (tile.downSince) {
      tile.breaks.push([tile.downSince, now]);
      tile.downSince = null;
    }
  } else if (up === false) {
    tile.tries = (tile.tries ?? 0) + 1;
    beat = tile.downSince || tile.tries > retries ? DOWN : RETRY;
    if (beat === DOWN) tile.downSince ??= now;
  }
  tile.beats = [...tile.beats, [now, beat, ms]].slice(-BEATS);
  if (beat === UP || beat === DOWN) {
    const slot = Math.floor(now / HOUR) * HOUR;
    if (tile.hours.at(-1)?.[0] !== slot) tile.hours.push([slot, 0, 0]);
    tile.hours.at(-1)[beat === UP ? 1 : 2] += 1;
  }
  tile.hours = tile.hours.filter(([slot]) => slot > now - KEEP);
  tile.breaks = tile.breaks.filter(([, to]) => to > now - KEEP_BREAKS);
  return beat;
}

function save(data, now) {
  const tiles = Object.fromEntries(
    Object.entries(data.tiles).map(([key, { hours, breaks, downSince = null }]) => [key, { hours, breaks, downSince }]),
  );
  writeAtomic(FILE, JSON.stringify({ tiles }));
  data.saved = now;
}

export async function checkUptime(now = Date.now(), look = readChoices()) {
  const data = state();
  if (look.uptime !== "show") return;
  if (now - data.listed >= MINUTE) {
    data.listed = now;
    const found = (await tilesWithWidgets()).map((service) => [keyOf(service.group, service.name), targetsOf(service)]);
    data.targets = new Map(found.filter(([, targets]) => targets.length));
    // Of a tile that is gone the past is kept as long as it would be anyway.
    Object.entries(data.tiles).forEach(([key, tile]) => {
      if (!data.targets.has(key) && !tile.hours.some(([slot]) => slot > now - KEEP)) delete data.tiles[key];
    });
  }
  let changed = false;
  await Promise.all(
    [...data.targets].map(async ([key, targets], place) => {
      data.tiles[key] ??= { beats: [], hours: [], breaks: [] };
      const tile = data.tiles[key];
      // The first questions are spread over a few seconds.
      tile.next ??= now + (place % 3) * TICK;
      if (tile.busy || tile.next > now + 500) return;
      tile.busy = true;
      try {
        const before = tile.downSince;
        const beat = note(tile, await ask(targets, look.uptimeTimeout * 1000), look.uptimeRetries, now);
        changed ||= before !== tile.downSince;
        tile.next = now + (beat === RETRY ? look.uptimeRetryEvery : look.uptimeEvery) * 1000;
      } finally {
        tile.busy = false;
      }
    }),
  );
  if (changed || now - data.saved >= 5 * MINUTE) save(data, now);
}

export function startUptime() {
  const data = state();
  if (data.timer) return;
  const run = () => checkUptime().catch((error) => logger.error("Availability: %s", error?.message ?? error));
  data.timer = setInterval(run, TICK);
  data.timer.unref?.();
}

const percent = (hours, from) => {
  const [up, down] = hours
    .filter(([slot]) => slot >= from)
    .reduce(([ups, downs], [, good, bad]) => [ups + good, downs + bad], [0, 0]);
  return up + down ? Math.floor((1000 * up) / (up + down)) / 10 : null;
};

// Squares of equal length; one with any break in it shows it.
function squares(hours, count, length, now) {
  const end = Math.floor(now / HOUR) * HOUR + HOUR;
  return Array.from({ length: count }, (_, place) => {
    const from = end - (count - place) * length;
    const within = hours.filter(([slot]) => slot >= from && slot < from + length);
    if (!within.length) return [from, UNKNOWN];
    return [from, within.some(([, , down]) => down) ? DOWN : UP];
  });
}

const seen = (tile, now) => ({
  beats: tile.beats.slice(-40),
  day: percent(tile.hours, now - DAY),
  down: tile.downSince ? Math.floor((now - tile.downSince) / MINUTE) : null,
});

export function publicUptime(now = Date.now()) {
  const { tiles, targets } = state();
  return Object.fromEntries(
    Object.entries(tiles)
      .filter(([key]) => targets.has(key))
      .map(([key, tile]) => [key, seen(tile, now)]),
  );
}

export function uptimeOf(group, name, now = Date.now()) {
  const { tiles, targets } = state();
  const key = keyOf(group, name);
  const tile = tiles[key];
  if (!tile || !targets.has(key)) return null;
  return {
    ...seen(tile, now),
    week: percent(tile.hours, now - KEEP),
    hours: squares(tile.hours, 24, HOUR, now),
    days: squares(tile.hours, 28, 6 * HOUR, now),
    breaks: tile.breaks.slice(-5).reverse(),
  };
}

export const breaksSince = (since) =>
  Object.entries(state().tiles).flatMap(([key, { breaks }]) => {
    const [group, name] = JSON.parse(key);
    return breaks.filter(([, to]) => to > since).map(([from, to]) => ({ group, name, from, to }));
  });
