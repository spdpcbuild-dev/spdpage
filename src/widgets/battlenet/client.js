// A small reader of the official Battle.net API (https://develop.battle.net). Blizzard gives data of characters and
// profiles in single games; there is no list of friends and nothing about who is online.
import {
  createNetwork,
  gamesWanted,
  HOUR,
  listOf,
  mark,
  MINUTE,
  orNothing,
  ReaderError,
  SECOND,
  secure,
} from "spdpage/gaming/reader";

const TOKEN = "https://oauth.battle.net/token";
const regions = ["eu", "us", "kr", "tw"];

const network = createNetwork();
export const { forget } = network;

const slug = (realm) => decodeURIComponent(realm).trim().toLowerCase().replace(/['’]/g, "").replace(/\s+/g, "-");

// The way a player is written tells the game: an address of a profile, Name#1234 (Diablo III), Name-Realm (World of
// Warcraft) or 2/1/1234567 (StarCraft II).
export function playerOf(value) {
  const text = String(value ?? "").trim();
  const starcraft = /(?:^|\/profile\/)([1235])\/([12])\/(\d+)/.exec(text);
  if (starcraft) return { game: "sc2", path: starcraft.slice(1, 4).join("/") };
  const diablo = /^([^#/\s]+)#(\d+)$/.exec(text) ?? /diablo.*\/profile\/([^/]+)-(\d+)/i.exec(text);
  if (diablo) return { game: "d3", path: `${encodeURIComponent(decodeURIComponent(diablo[1]))}-${diablo[2]}` };
  const address = /\/character\/(\w+)\/([^/]+)\/([^/?#]+)/.exec(text);
  const [region, realm, name] = address
    ? address.slice(1, 4)
    : [null, ...(/^([^\s/-]+)\s*[-@]\s*(.+)$/.exec(text)?.slice(1, 3).reverse() ?? [])];
  if (!realm || !name) return null;
  const character = encodeURIComponent(decodeURIComponent(name).toLowerCase());
  return { game: "wow", region, path: `${encodeURIComponent(slug(realm))}/${character}` };
}

function reader(id, secret, region) {
  const place = `${mark(`${id}:${secret}`)}:${region}`;
  const keep = (name, life, work) => network.remember(`${place}:${name}`, life, work);
  const token = () =>
    keep("token", 12 * HOUR, async () => {
      const response = await network.ask(TOKEN, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
        },
        body: "grant_type=client_credentials",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.access_token) throw new ReaderError("key");
      return data.access_token;
    });
  return (path, life, namespace) =>
    keep(path, life, async () => {
      const query = new URLSearchParams({
        locale: "en_US",
        ...(namespace ? { namespace: `${namespace}-${region}` } : {}),
      });
      const response = await network.ask(`https://${region}.api.blizzard.com${path}?${query}`, {
        headers: { Authorization: `Bearer ${await token()}` },
      });
      if (response.status === 401) throw new ReaderError("key");
      if (response.status === 404) throw new ReaderError("missing");
      const data = await response.json().catch(() => null);
      if (!response.ok || !data || data.code === "NOTFOUND") {
        throw new ReaderError(data?.code === "NOTFOUND" ? "missing" : "denied");
      }
      return data;
    });
}

// Some games count in seconds, others in milliseconds.
const time = (value) => (value > 0 ? new Date(value < 1e11 ? value * SECOND : value).toISOString() : null);

async function character(get, path, details = false) {
  const root = `/profile/wow/character/${path}`;
  const [data, media, keys] = await Promise.all([
    get(root, 5 * MINUTE, "profile"),
    orNothing(get(`${root}/character-media`, HOUR, "profile")),
    details ? orNothing(get(`${root}/mythic-keystone-profile`, 15 * MINUTE, "profile")) : null,
  ]);
  return {
    data,
    keys,
    person: {
      id: path,
      name: data.name,
      avatar: secure(media?.assets?.find(({ key }) => key === "avatar")?.value),
      online: null,
      seen: time(data.last_login_timestamp),
      game: null,
      level: data.level ?? null,
      kind: [data.active_spec?.name, data.character_class?.name].filter(Boolean).join(" "),
    },
  };
}

async function warcraft(get, path, { friends, count }) {
  const { data, keys, person } = await character(get, path, true);
  const names = listOf(friends);
  const others = await Promise.all(
    names.map(async (name) => {
      const other = playerOf(name);
      return other?.game === "wow" ? orNothing(character(get, other.path)) : null;
    }),
  );
  return {
    player: { ...person, clan: data.guild?.name ?? null },
    numbers: {
      level: data.level ?? null,
      itemLevel: data.equipped_item_level ?? null,
      achievements: data.achievement_points ?? null,
      mythic: keys?.current_mythic_rating ? Math.round(keys.current_mythic_rating.rating) : null,
    },
    games: (keys?.current_period?.best_runs ?? [])
      .sort((a, b) => b.keystone_level - a.keystone_level)
      .slice(0, count)
      .map((run) => ({ name: run.dungeon?.name, last: time(run.completed_timestamp), key: run.keystone_level })),
    people:
      names.length > 0
        ? { list: others.filter(Boolean).map((other) => other.person), unknown: names.filter((name, i) => !others[i]) }
        : null,
  };
}

async function diablo(get, path, { count }) {
  const data = await get(`/d3/profile/${path}/`, 10 * MINUTE);
  const heroes = [...(data.heroes ?? [])].sort((a, b) => b["last-updated"] - a["last-updated"]);
  return {
    player: {
      name: data.battleTag,
      avatar: null,
      online: null,
      seen: time(data.lastUpdated),
      clan: data.guildName || null,
    },
    numbers: {
      paragon: data.paragonLevel ?? null,
      season: data.paragonLevelSeason ?? null,
      elites: data.kills?.elites ?? null,
      heroes: heroes.length,
    },
    games: heroes.slice(0, count).map((hero) => ({
      name: hero.name,
      last: time(hero["last-updated"]),
      kind: hero.class,
      level: hero.level,
    })),
    people: null,
  };
}

async function starcraft(get, path, { count }) {
  const [data, history] = await Promise.all([
    get(`/sc2/profile/${path}`, 10 * MINUTE),
    count > 0 ? orNothing(get(`/sc2/legacy/profile/${path}/matches`, 10 * MINUTE)) : null,
  ]);
  const matches = history?.matches ?? [];
  return {
    player: {
      name: data.summary?.displayName,
      avatar: secure(data.summary?.portrait),
      online: null,
      seen: time(matches[0]?.date),
    },
    numbers: {
      league: data.career?.current1v1LeagueName || null,
      matches: data.career?.totalCareerGames ?? null,
      seasonMatches: data.career?.totalGamesThisSeason ?? null,
      points: data.summary?.totalAchievementPoints ?? null,
    },
    games: matches
      .slice(0, count)
      .map((match) => ({ name: match.map, last: time(match.date), kind: match.type, result: match.decision })),
    people: null,
  };
}

const readers = { wow: warcraft, d3: diablo, sc2: starcraft };

export async function readBattlenet({ clientId, clientSecret, player, region, friends, games }) {
  const [id, secret] = [clientId, clientSecret].map((value) => String(value ?? "").trim());
  if (!id || !secret) throw new ReaderError("key");
  const wanted = playerOf(player);
  if (!wanted) throw new ReaderError("missing");
  const place = [wanted.region, region, "eu"].find((value) => regions.includes(value));
  const get = reader(id, secret, place);
  return {
    game: wanted.game,
    ...(await readers[wanted.game](get, wanted.path, { friends, count: gamesWanted(games) })),
  };
}
