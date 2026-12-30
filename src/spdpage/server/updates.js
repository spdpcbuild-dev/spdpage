// Newer versions of the applications with a widget, as Dozzle tells them of their containers. Nothing is guessed: a tile
// whose container is not certain has no mark. Kept in config/spdpage/updates.json.
import { join } from "path";

import { MINUTE } from "spdpage/gaming/reader";
import { shared } from "spdpage/server/shared";
import { DATA_DIR, readChoices, readJson, writeAtomic } from "spdpage/server/store";
import { tilesWithWidgets } from "spdpage/server/tiles";
import { readDozzle } from "widgets/dozzle/client";

const FILE = join(DATA_DIR, "updates.json");
// The reader lets Dozzle ask the registries once an hour; this only notices sooner that a container was updated.
const EVERY = 10 * MINUTE;

// Where the changes of an application are described
const repositories = {
  sonarr: "Sonarr/Sonarr",
  radarr: "Radarr/Radarr",
  lidarr: "Lidarr/Lidarr",
  prowlarr: "Prowlarr/Prowlarr",
  seerr: "seerr-team/seerr",
  portainer: "portainer/portainer",
  dozzle: "amir20/dozzle",
  immich: "immich-app/immich",
  uptimekuma: "louislam/uptime-kuma",
};
const linkOf = ({ widgets }) => {
  const known = widgets.find(({ type }) => Object.hasOwn(repositories, type));
  return known && `https://github.com/${repositories[known.type]}/releases`;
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

const keyOf = ({ group, name }) => JSON.stringify([group, name]);

// Null when a Dozzle did not answer or is still asking the registries.
export async function findUpdates(tiles) {
  const watchers = tiles.flatMap(({ widgets }) => widgets.filter(({ type }) => type === "dozzle"));
  const lists = await Promise.all(watchers.map((widget) => readDozzle(widget, Infinity).catch(() => null)));
  if (lists.some((list) => !list || list.numbers.updates === null)) return null;
  const containers = lists.flatMap((list) => list.containers);
  return tiles.flatMap((tile) => {
    const container = containerOf(tile, containers);
    if (!container?.newer) return [];
    const link = linkOf(tile);
    return [[keyOf(tile), { from: container.from, to: container.to, ...(link && { link }) }]];
  });
}

export async function checkUpdates(now = Date.now()) {
  const data = state();
  if (readChoices().updates !== "show" || data.busy || now - data.asked < EVERY) return;
  data.busy = true;
  data.asked = now;
  try {
    const found = await findUpdates(await tilesWithWidgets());
    if (!found) return;
    const before = JSON.stringify(data.found);
    data.found = Object.fromEntries(
      found.map(([key, update]) => {
        const old = data.found[key];
        const same = old && old.to === update.to && old.from === update.from;
        return [key, { ...update, since: same ? old.since : now }];
      }),
    );
    if (JSON.stringify(data.found) !== before) writeAtomic(FILE, JSON.stringify({ found: data.found }));
  } finally {
    data.busy = false;
  }
}

export const publicUpdates = () => (readChoices().updates === "show" ? state().found : {});
