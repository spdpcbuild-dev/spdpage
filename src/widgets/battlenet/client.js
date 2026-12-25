// A small reader of the official Battle.net API (https://develop.battle.net). Blizzard gives data of characters and
// profiles in single games; there is no list of friends and nothing about who is online.
import { playerOf } from "./player";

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
export { playerOf };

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

const D3_PICTURES = "https://assets.diablo3.blizzard.com/d3/icons";
const picture = (place, name) =>
  /^[\w-]+$/.test(name ?? "") ? `${D3_PICTURES}/${place}/${name.toLowerCase()}.png` : null;
// Classes whose pictures are not called like the class itself
const portraits = { crusader: "x1_crusader", necromancer: "p6_necro" };
const kindOf = (hero) =>
  String(hero.classSlug ?? hero.class ?? "")
    .toLowerCase()
    .replace(/\s+/g, "-");
const slots = "head shoulders neck torso hands bracers waist legs feet leftFinger rightFinger mainHand offHand".split(
  " ",
);

function heroOf(hero) {
  const kind = kindOf(hero);
  const file = portraits[kind] ?? kind.replace(/-/g, "");
  return {
    id: hero.id ?? null,
    name: hero.name,
    last: time(hero["last-updated"]),
    kind,
    level: hero.level ?? null,
    image: picture("portraits/64", file && `${file}_${hero.gender === 1 ? "female" : "male"}`),
    hardcore: hero.hardcore === true,
    seasonal: hero.seasonal === true,
  };
}

const newest = (heroes) => [...(heroes ?? [])].sort((a, b) => b["last-updated"] - a["last-updated"]);

async function adventurer(get, value) {
  const wanted = playerOf(value);
  if (wanted?.game !== "d3") return null;
  const data = await get(`/d3/profile/${wanted.path}/`, 15 * MINUTE);
  const [hero] = newest(data.heroes);
  return {
    id: wanted.path,
    name: data.battleTag,
    avatar: hero ? heroOf(hero).image : null,
    online: null,
    seen: time(data.lastUpdated),
    paragon: data.paragonLevel ?? null,
  };
}

async function diablo(get, path, { friends, count, region }) {
  const data = await get(`/d3/profile/${path}/`, 10 * MINUTE);
  const heroes = newest(data.heroes);
  const names = listOf(friends);
  const [details, others] = await Promise.all([
    // Greater rifts open at level 70, so other heroes than the newest have nothing more to tell
    Promise.all(
      heroes
        .slice(0, 20)
        .map((hero, i) =>
          hero.id && (i === 0 || hero.level >= 70)
            ? orNothing(get(`/d3/profile/${path}/hero/${hero.id}`, (i === 0 ? 10 : 60) * MINUTE))
            : null,
        ),
    ),
    Promise.all(names.map((name) => orNothing(adventurer(get, name)))),
  ]);
  const listed = heroes.map(heroOf);
  const [first] = details;
  const worn = slots.map((slot) => first?.items?.[slot]).filter((item) => item?.name);
  const acts = data.progression && Object.values(data.progression).filter((done) => done === true).length;
  return {
    player: {
      name: data.battleTag,
      avatar: listed[0]?.image ?? null,
      online: null,
      seen: time(data.lastUpdated),
      clan: data.guildName || null,
    },
    numbers: {
      paragon: data.paragonLevel ?? null,
      rift: Math.max(0, ...details.map((hero) => hero?.highestSoloRiftCompleted ?? 0)) || null,
      elites: data.kills?.elites ?? null,
      monsters: data.kills?.monsters ?? null,
      heroes: heroes.length,
      season: data.paragonLevelSeason || null,
      acts: acts === undefined ? null : `${acts}/5`,
    },
    hero:
      first && count > 0
        ? {
            ...listed[0],
            page: `https://${region}.diablo3.blizzard.com/en-us/profile/${path}/hero/${listed[0].id}`,
            stats: ["damage", "toughness", "healing"].map((name) => [name, Number(first.stats?.[name]) || null]),
            skills: (first.skills?.active ?? [])
              .filter(({ skill }) => skill?.name)
              .map(({ skill, rune }) => ({
                name: [skill.name, rune?.name].filter(Boolean).join(" · "),
                image: picture("skills/42", skill.icon),
              })),
            items: worn.map((item) => ({
              name: item.name,
              color: item.displayColor ?? null,
              image: picture("items/large", item.icon),
            })),
          }
        : null,
    games: (first ? listed.slice(1) : listed).slice(0, count),
    people: names.length > 0 ? { list: others.filter(Boolean), unknown: names.filter((name, i) => !others[i]) } : null,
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
    ...(await readers[wanted.game](get, wanted.path, { friends, count: gamesWanted(games), region: place })),
  };
}
