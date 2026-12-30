// Newer versions of the applications with a widget, as Dozzle tells them of their containers. Nothing is guessed: a tile
// whose container is not certain has no mark. Kept in config/spdpage/updates.json.
import { join } from "path";

import { webAddress } from "spdpage/defaults";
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

export const NONE = "-"; // chosen by hand: no mark on this tile

// The name of a container, with its host where two have the same one.
const labelOf = (container, containers) =>
  containers.filter(({ name }) => name === container.name).length > 1
    ? `${container.name} (${container.host})`
    : container.name;

// The container of a tile: the one chosen by hand, the one it names, or the only one of the same name or kind.
export function containerOf(tile, containers, choice) {
  const only = (list) => (list.length === 1 ? list[0] : undefined);
  if (choice) return only(containers.filter((container) => labelOf(container, containers) === choice));
  if (tile.container) return only(containers.filter(({ name }) => name === tile.container));
  return (
    only(containers.filter(({ name }) => plain(name) === plain(tile.name))) ??
    only(containers.filter(({ image }) => tile.widgets.some(({ type }) => imageOf(image) === plain(type))))
  );
}

const state = () =>
  shared("updates", () => ({ found: readJson(FILE)?.found ?? {}, asked: 0, busy: null, seen: { state: "waiting" } }));

const keyOf = ({ group, name }) => JSON.stringify([group, name]);
const web = (address) => (webAddress.test(address ?? "") ? address.replace(/\/+$/, "") : null);

// What Dozzle says now: its state, all containers and those of the tiles.
export async function readUpdates(tiles, { updatesOf = {} } = {}) {
  const watchers = tiles.flatMap(({ href, widgets }) =>
    widgets.filter(({ type }) => type === "dozzle").map((widget) => ({ widget, link: web(href) })),
  );
  if (!watchers.length) return { state: "none" };
  const lists = await Promise.all(watchers.map(({ widget }) => readDozzle(widget, Infinity).catch(() => null)));
  if (lists.includes(null)) return { state: "down" };
  const containers = lists.flatMap((list, place) =>
    list.containers.map((container) => ({ ...container, base: watchers[place].link })),
  );
  return {
    state: lists.some(({ numbers }) => numbers.updates === null) ? "waiting" : "ok",
    containers: containers.map((container) => labelOf(container, containers)).sort((a, b) => a.localeCompare(b)),
    tiles: tiles.map((tile) => {
      const own = containerOf(tile, containers);
      const choice = updatesOf[keyOf(tile)];
      const container = choice ? containerOf(tile, containers, choice) : own;
      return {
        key: keyOf(tile),
        name: tile.name,
        own: own ? labelOf(own, containers) : null,
        newer: container?.newer
          ? { from: container.from, to: container.to, id: container.id, base: container.base, link: linkOf(tile) }
          : null,
      };
    }),
  };
}

async function check(data, now) {
  data.asked = now;
  const seen = await readUpdates(await tilesWithWidgets(), readChoices());
  data.seen = { ...seen, at: now };
  // What is known stays while Dozzle does not answer or still asks the registries.
  if (seen.state === "down" || seen.state === "waiting") return;
  const before = JSON.stringify(data.found);
  data.found = Object.fromEntries(
    (seen.tiles ?? [])
      .filter(({ newer }) => newer)
      .map(({ key, newer }) => {
        const old = data.found[key];
        const same = old && old.to === newer.to && old.from === newer.from;
        return [key, { ...newer, since: same ? old.since : now }];
      }),
  );
  if (JSON.stringify(data.found) !== before) writeAtomic(FILE, JSON.stringify({ found: data.found }));
}

export async function checkUpdates(now = Date.now(), force = false) {
  const data = state();
  if (readChoices().updates !== "show" || (!force && now - data.asked < EVERY)) return;
  data.busy ??= check(data, now).finally(() => {
    data.busy = null;
  });
  await data.busy;
}

// The mark only tells; it leads to the container in Dozzle, where it can be updated.
export function publicUpdates() {
  const { updates, dozzleLink } = readChoices();
  if (updates !== "show") return {};
  return Object.fromEntries(
    Object.entries(state().found).map(([key, { id, base, ...update }]) => {
      const place = dozzleLink || base;
      return [key, { ...update, ...(place && { open: id ? `${place}/container/${encodeURIComponent(id)}` : place }) }];
    }),
  );
}

export async function updatesOverview() {
  await checkUpdates(Date.now(), true);
  const { state: dozzle, at = null, containers = [], tiles = [] } = state().seen;
  const known = publicUpdates();
  return {
    state: dozzle,
    at,
    containers,
    tiles: tiles.map(({ key, name, own }) => ({ key, name, own, update: known[key] ?? null })),
  };
}
