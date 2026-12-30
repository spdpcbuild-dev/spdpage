// What happened since a visit: breaks that are over, films and episodes that came, disks that filled up and newer
// versions. Breaks of hosts and sizes of disks are kept in config/spdpage/news.json for 30 days.
import { join } from "path";

import { json, keep } from "spdpage/extended/ask";
import { DAY, HOUR, MINUTE } from "spdpage/gaming/reader";
import { shared } from "spdpage/server/shared";
import { DATA_DIR, readChoices, readJson, writeAtomic } from "spdpage/server/store";
import { tilesWithWidgets } from "spdpage/server/tiles";
import { publicUpdates } from "spdpage/server/updates";
import { breaksSince } from "spdpage/server/uptime";

const FILE = join(DATA_DIR, "news.json");
const KEEP = 30 * DAY;
const SHORT = 2 * MINUTE; // a break shorter than this is no news

const state = () =>
  shared("news", () => {
    const saved = readJson(FILE);
    return { disks: saved?.disks ?? {}, breaks: saved?.breaks ?? [], down: saved?.down ?? {} };
  });
const save = ({ disks, breaks, down }) => writeAtomic(FILE, JSON.stringify({ disks, breaks, down }));

const nameOf = (host) => host.name || "SPDpage";

// One size an hour of every disk.
export function recordDisks(hosts, now = Date.now()) {
  const data = state();
  const slot = Math.floor(now / HOUR) * HOUR;
  let changed = false;
  hosts
    .filter(({ online }) => online)
    .forEach((host) =>
      (host.disks ?? []).forEach((disk) => {
        if (!Number.isFinite(disk.used)) return;
        const key = JSON.stringify([nameOf(host), disk.path]);
        const sizes = data.disks[key] ?? [];
        if (sizes.at(-1)?.[0] === slot) return;
        data.disks[key] = [...sizes.filter(([at]) => at > now - KEEP), [slot, disk.used]];
        changed = true;
      }),
    );
  if (!changed) return;
  Object.entries(data.disks).forEach(([key, sizes]) => sizes.at(-1)[0] < now - KEEP && delete data.disks[key]);
  save(data);
}

export function watchHostBreaks(hosts, now = Date.now()) {
  const data = state();
  let changed = false;
  hosts.forEach((host) => {
    const name = nameOf(host);
    if (!host.online && !data.down[name]) data.down[name] = now;
    else if (host.online && data.down[name]) {
      data.breaks.push([name, data.down[name], now]);
      delete data.down[name];
    } else return;
    changed = true;
  });
  if (!changed) return;
  data.breaks = data.breaks.filter(([, , to]) => to > now - KEEP);
  save(data);
}

const together = (list) => {
  const groups = Map.groupBy(
    list.filter(({ from, to }) => to - from >= SHORT),
    ({ host, group, name }) => JSON.stringify([host, group, name]),
  );
  return [...groups.values()].map((all) => ({
    kind: "breaks",
    ...all[0],
    from: Math.min(...all.map(({ from }) => from)),
    to: Math.max(...all.map(({ to }) => to)),
    count: all.length,
    minutes: Math.round(all.reduce((sum, { from, to }) => sum + (to - from), 0) / MINUTE),
  }));
};

// A change that can be seen: at least 0.5% of the disk and 1 GB.
export function diskNews(hosts, since) {
  const { disks } = state();
  return hosts.flatMap((host) =>
    (host.disks ?? []).flatMap((disk) => {
      const sizes = disks[JSON.stringify([nameOf(host), disk.path])] ?? [];
      const then = sizes.findLast(([at]) => at <= since) ?? sizes[0];
      if (!then || !Number.isFinite(disk.used) || !(disk.total > 0)) return [];
      const more = disk.used - then[1];
      if (Math.abs(more) < Math.max(1e9, disk.total / 200)) return [];
      const free = disk.total - disk.used;
      return [{ kind: "disks", host: host.name ?? "", disk: disk.name ?? disk.path, more, free }];
    }),
  );
}

const imported = ["downloadFolderImported", "seriesFolderImported", "movieFolderImported", "trackFileImported"];
const libraries = {
  sonarr: { version: "v3", id: ({ episodeId }) => episodeId, what: "episodes" },
  radarr: { version: "v3", id: ({ movieId }) => movieId, what: "films" },
  lidarr: { version: "v1", id: ({ albumId }) => albumId, what: "albums" },
};

async function arrived(tile, since) {
  const widget = tile.widgets.find(({ type }) => Object.hasOwn(libraries, type));
  if (!widget) return [];
  const { version, id, what } = libraries[widget.type];
  const date = new Date(since).toISOString();
  const list = await keep(widget, `since:${since}`, 5 * MINUTE, () =>
    json(widget, `/api/${version}/history/since?${new URLSearchParams({ date })}`, {
      headers: { "X-Api-Key": widget.key ?? "" },
    }),
  );
  if (!Array.isArray(list)) return [];
  const count = new Set(list.filter(({ eventType }) => imported.includes(eventType)).map(id)).size;
  return count ? [{ kind: "downloads", group: tile.group, name: tile.name, what, count }] : [];
}

export async function newsSince(since, hosts, now = Date.now()) {
  const from = Math.max(since, now - KEEP);
  const about = readChoices().newsAbout;
  const news = [];
  if (about.includes("downloads")) {
    const tiles = await tilesWithWidgets();
    news.push(...(await Promise.all(tiles.map((tile) => arrived(tile, from).catch(() => [])))).flat());
  }
  if (about.includes("breaks")) {
    const ofHosts = state()
      .breaks.filter(([, , to]) => to > from)
      .map(([host, start, to]) => ({ host, from: start, to }));
    news.push(...together([...breaksSince(from), ...ofHosts]));
  }
  if (about.includes("disks")) news.push(...diskNews(hosts ?? [], from));
  if (about.includes("updates")) {
    Object.entries(publicUpdates())
      .filter(([, update]) => update.since > from)
      .forEach(([key, { to, open }]) => {
        const [group, name] = JSON.parse(key);
        news.push({ kind: "updates", group, name, version: to, ...(open && { open }) });
      });
  }
  return news;
}
