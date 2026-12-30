// Newer versions of the applications with a widget. Only what an application says of itself, or what Dozzle says of its
// container, counts; nothing is guessed. Asked every six hours, kept in config/spdpage/updates.json.
import { join } from "path";

import { json } from "spdpage/extended/ask";
import { HOUR, MINUTE } from "spdpage/gaming/reader";
import { shared } from "spdpage/server/shared";
import { DATA_DIR, readChoices, readJson, writeAtomic } from "spdpage/server/store";
import { tilesWithWidgets } from "spdpage/server/tiles";
import { readDozzle } from "widgets/dozzle/client";

const FILE = join(DATA_DIR, "updates.json");
const EVERY = 6 * HOUR;
const LINES = 6;

const withKey = ({ key }) => ({ headers: { "X-Api-Key": key ?? "" } });
const releases = (name) => `https://github.com/${name}/releases`;
const strings = (value) => (Array.isArray(value) ? value.filter((line) => typeof line === "string" && line) : []);

// Sonarr and its family list the latest versions with what changed in them.
const family = (version, repository) => async (widget) => {
  const list = await json(widget, `/api/${version}/update`, withKey(widget));
  if (!Array.isArray(list)) return null;
  const place = list.findIndex(({ installed }) => installed);
  const [latest] = list;
  if (!latest?.installable) return null;
  const newer = list.slice(0, place < 0 ? 1 : place);
  return {
    from: list[place]?.version ?? null,
    to: latest.version ?? null,
    changes: newer.flatMap(({ changes }) => [...strings(changes?.new), ...strings(changes?.fixed)]).slice(0, LINES),
    link: releases(repository),
  };
};

const seerr = async (widget) => {
  const { updateAvailable, version } = (await json(widget, "/api/v1/status", withKey(widget))) ?? {};
  return updateAvailable ? { from: version ?? null, to: null, link: releases("seerr-team/seerr") } : null;
};

export const askers = {
  sonarr: family("v3", "Sonarr/Sonarr"),
  radarr: family("v3", "Radarr/Radarr"),
  lidarr: family("v1", "Lidarr/Lidarr"),
  prowlarr: family("v1", "Prowlarr/Prowlarr"),
  seerr,
  overseerr: seerr,
  jellyseerr: seerr,
  async portainer(widget) {
    const answer = (await json(widget, "/api/system/version", withKey(widget))) ?? {};
    if (!answer.UpdateAvailable) return null;
    return {
      from: answer.ServerVersion ?? null,
      to: answer.LatestVersion || null,
      link: releases("portainer/portainer"),
    };
  },
};

const plain = (name) =>
  String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const imageOf = (image) =>
  plain(
    String(image ?? "")
      .replace(/@.*$/, "")
      .replace(/:[^/]*$/, "")
      .replace(/^.*\//, ""),
  );

// The container of a tile: the one it names, or the only one of the same name or kind.
export function containerOf(tile, containers) {
  const only = (list) => (list.length === 1 ? list[0] : undefined);
  if (tile.container) return only(containers.filter(({ name }) => name === tile.container));
  return (
    only(containers.filter(({ name }) => plain(name) === plain(tile.name))) ??
    only(containers.filter(({ image }) => tile.widgets.some(({ type }) => imageOf(image) === plain(type))))
  );
}

const state = () => shared("updates", () => ({ found: readJson(FILE)?.found ?? {}, asked: 0, busy: false }));

export async function findUpdates(tiles) {
  const found = new Map();
  const failed = new Set();
  const keyOf = ({ group, name }) => JSON.stringify([group, name]);
  await Promise.all(
    tiles.map(async (tile) => {
      const widget = tile.widgets.find(({ type }) => Object.hasOwn(askers, type));
      if (!widget) return;
      try {
        found.set(keyOf(tile), await askers[widget.type](widget));
      } catch {
        failed.add(keyOf(tile)); // the tile itself says when an application does not answer
      }
    }),
  );
  const watchers = tiles.flatMap(({ widgets }) => widgets.filter(({ type }) => type === "dozzle"));
  const lists = await Promise.all(
    watchers.map((widget) =>
      readDozzle(widget, Infinity).then(
        (answer) => (answer.numbers.updates === null ? null : answer),
        () => null,
      ),
    ),
  );
  if (lists.includes(null)) tiles.forEach((tile) => failed.add(keyOf(tile)));
  const containers = lists.filter(Boolean).flatMap(({ containers: all }) => all);
  tiles
    .filter((tile) => !found.get(keyOf(tile)))
    .forEach((tile) => {
      const container = containerOf(tile, containers);
      if (container?.newer) found.set(keyOf(tile), { from: container.from, to: container.to });
    });
  return { found: new Map([...found].filter(([, update]) => update)), failed };
}

export async function checkUpdates(now = Date.now()) {
  const data = state();
  if (readChoices().updates !== "show" || data.busy || now - data.asked < EVERY) return;
  data.busy = true;
  data.asked = now;
  try {
    const { found, failed } = await findUpdates(await tilesWithWidgets());
    const before = data.found;
    const kept = Object.entries(before).filter(([key]) => failed.has(key) && !found.has(key));
    data.found = Object.fromEntries([
      ...kept,
      ...[...found].map(([key, update]) => {
        const old = before[key];
        const same = old && old.to === (update.to ?? null) && old.from === (update.from ?? null);
        return [key, { from: null, to: null, ...update, since: same ? old.since : now }];
      }),
    ]);
    // Dozzle asks the registries for a while; when something did not answer, it is asked again sooner.
    if (failed.size) data.asked = now - EVERY + 10 * MINUTE;
    writeAtomic(FILE, JSON.stringify({ found: data.found }));
  } finally {
    data.busy = false;
  }
}

export const publicUpdates = () => (readChoices().updates === "show" ? state().found : {});
