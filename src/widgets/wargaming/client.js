// A small reader of the official Wargaming.net Public API (https://developers.wargaming.net). It only reads.
import {
  createNetwork,
  DAY,
  gamesWanted,
  listOf,
  mark,
  MINUTE,
  orNothing,
  ReaderError,
  SECOND,
  secure,
} from "spdpage/gaming/reader";

const kinds = {
  wot: {
    host: "worldoftanks",
    stats: "tanks/stats",
    id: "tank_id",
    block: "all",
    names: "encyclopedia/vehicles",
    picture: "big_icon",
    rating: "global_rating",
  },
  wotb: {
    host: "wotblitz",
    stats: "tanks/stats",
    id: "tank_id",
    block: "all",
    names: "encyclopedia/vehicles",
    picture: "preview",
  },
  wows: {
    host: "worldofwarships",
    stats: "ships/stats",
    id: "ship_id",
    block: "pvp",
    names: "encyclopedia/ships",
    picture: "small",
    rating: "leveling_tier",
  },
};
const regions = ["eu", "com", "asia"];

const network = createNetwork();
export const { forget } = network;

// Problems come with status 200 and a name of the error.
function reasonOf(message) {
  if (/APPLICATION_ID|APPLICATION_IS_BLOCKED/.test(message)) return "key";
  if (/INVALID_IP_ADDRESS/.test(message)) return "address";
  if (/REQUEST_LIMIT/.test(message)) return "limit";
  if (/SOURCE_NOT_AVAILABLE/.test(message)) return "down";
  if (/NOT_FOUND|SEARCH|ACCOUNT_ID/.test(message)) return "missing";
  return "denied";
}

// Takes a nickname or the address of a profile, which holds the number of the account.
export function partOf(value) {
  const text = String(value ?? "").trim();
  const [, id] = /\/(?:accounts|account|player)\/(\d+)/.exec(text) ?? [];
  return id ? { id } : { name: text };
}

function reader(key, game, region) {
  const kind = kinds[game];
  const place = `${mark(key)}:${game}:${region}`;
  const keep = (name, life, work) => network.remember(`${place}:${name}`, life, work);
  const get = async (method, query) => {
    const url = `https://api.${kind.host}.${region}/${game}/${method}/`;
    const response = await network.ask(
      `${url}?${new URLSearchParams({ application_id: key, language: "en", ...query })}`,
    );
    const answer = await response.json().catch(() => null);
    if (answer?.status !== "ok") throw new ReaderError(reasonOf(String(answer?.error?.message ?? "")));
    return answer.data;
  };
  return {
    account: ({ id, name }) =>
      id ??
      keep(`name:${name.toLowerCase()}`, DAY, async () => {
        const [found] = (await get("account/list", { search: name, type: "exact" })) ?? [];
        if (!found) throw new ReaderError("missing");
        return String(found.account_id);
      }),
    infos: (ids) => keep(`info:${ids.join()}`, 5 * MINUTE, () => get("account/info", { account_id: ids.join(",") })),
    clan: (id) =>
      keep(`clan:${id}`, DAY, async () => {
        const query = { account_id: id, ...(game === "wot" ? {} : { extra: "clan" }) };
        return (await get("clans/accountinfo", query))?.[id]?.clan?.tag ?? null;
      }),
    vehicles: (id) =>
      keep(`vehicles:${id}`, 15 * MINUTE, async () => (await get(kind.stats, { account_id: id }))?.[id] ?? []),
    names: (ids) =>
      keep(`names:${ids.join()}`, DAY, () => get(kind.names, { [kind.id]: ids.join(","), fields: "name,tier,images" })),
  };
}

const time = (seconds) => (seconds > 0 ? new Date(seconds * SECOND).toISOString() : null);
const share = (part, whole) => (whole > 0 ? (100 * part) / whole : null);

const personOf = (info) => ({
  id: String(info.account_id),
  name: info.nickname,
  avatar: null,
  online: null, // the API tells only when somebody played, not whether they play now
  seen: time(Math.max(info.last_battle_time ?? 0, info.logout_at ?? 0)),
  game: null,
});

// Vehicles by the last battle where the game tells it, otherwise those played most.
async function vehiclesOf(read, kind, account, count) {
  const all = ((await orNothing(read.vehicles(account))) ?? []).filter((item) => item[kind.block]?.battles > 0);
  const recent = all.some((item) => item.last_battle_time > 0);
  const order = recent ? (item) => item.last_battle_time ?? 0 : (item) => item[kind.block].battles;
  const chosen = all.sort((a, b) => order(b) - order(a)).slice(0, count);
  const names = chosen.length > 0 ? ((await orNothing(read.names(chosen.map((item) => item[kind.id])))) ?? {}) : {};
  return {
    recent,
    games: chosen.map((item) => {
      const known = names[item[kind.id]];
      const { battles, wins } = item[kind.block];
      return {
        name: known?.name ?? `#${item[kind.id]}`,
        tier: known?.tier ?? null,
        image: secure(known?.images?.[kind.picture]),
        last: time(item.last_battle_time),
        battles,
        winRate: share(wins, battles),
      };
    }),
  };
}

export async function readWargaming({ key, game, region, player, friends, games }) {
  if (typeof key !== "string" || !key.trim()) throw new ReaderError("key");
  const chosen = kinds[game] ? game : "wot";
  const read = reader(key.trim(), chosen, regions.includes(region) ? region : "eu");
  const wanted = partOf(player);
  if (!wanted.id && !wanted.name) throw new ReaderError("missing");
  const account = await read.account(wanted);
  const names = listOf(friends);
  const found = await Promise.all(names.map((name) => orNothing(Promise.resolve(read.account(partOf(name))))));
  const others = [...new Set(found.filter((id) => id && id !== account))];
  const count = gamesWanted(games);
  const [infos, clan, vehicles] = await Promise.all([
    read.infos([account, ...others]),
    orNothing(read.clan(account)),
    count > 0 ? vehiclesOf(read, kinds[chosen], account, count) : { recent: true, games: [] },
  ]);
  const info = infos?.[account];
  if (!info) throw new ReaderError("missing");
  const stats = info.statistics?.[kinds[chosen].block];
  const battles = stats?.battles;
  return {
    player: { ...personOf(info), clan },
    numbers:
      battles > 0
        ? {
            battles,
            wins: share(stats.wins, battles),
            damage: Math.round((stats.damage_dealt ?? 0) / battles),
            frags: (stats.frags ?? 0) / battles,
            survived: share(stats.survived_battles, battles),
            rating: info[kinds[chosen].rating] ?? null,
          }
        : null,
    ...vehicles,
    people:
      names.length > 0
        ? {
            list: others
              .map((id) => infos[id])
              .filter(Boolean)
              .map(personOf)
              .sort((a, b) => String(b.seen).localeCompare(String(a.seen))),
            unknown: names.filter((name, index) => !found[index]),
          }
        : null,
  };
}
