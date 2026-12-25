// A small reader of the official Steam Web API (https://steamcommunity.com/dev). It only reads.
import {
  createNetwork,
  DAY,
  gamesWanted,
  HOUR,
  inOrder,
  isAll,
  listOf,
  mark,
  MAX_PEOPLE,
  MINUTE,
  orNothing,
  ReaderError,
  SECOND,
  secure,
} from "spdpage/gaming/reader";

const API = "https://api.steampowered.com";
const ICONS = "https://media.steampowered.com/steamcommunity/public/images/apps";
const COVERS = "https://cdn.cloudflare.steamstatic.com/steam/apps";

const network = createNetwork();
export const { forget } = network;

async function get(key, method, query, whenRefused = "key") {
  const response = await network.ask(`${API}/${method}/?${new URLSearchParams({ key, format: "json", ...query })}`);
  if (response.status === 401 || response.status === 403) throw new ReaderError(whenRefused);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new ReaderError(response.status === 400 ? "key" : "denied");
  return data;
}

// Takes a SteamID, the name from the address of a profile, or the whole address.
export function partOf(value) {
  const text = String(value ?? "").trim();
  const [, inside] = /steamcommunity\.com\/(?:id|profiles)\/([^/?#]+)/i.exec(text) ?? [];
  return inside ? decodeURIComponent(inside) : text;
}
const isId = (value) => /^7656119\d{10}$/.test(value);

const iconOf = (id, hash) => (hash ? `${ICONS}/${id}/${hash}.jpg` : null);
const coverOf = (id) => (Number(id) > 0 && Number(id) < 2 ** 32 ? `${COVERS}/${id}/capsule_sm_120.jpg` : null);

function personOf(data, icons) {
  const online = Number(data.personastate) > 0 || Boolean(data.gameextrainfo);
  return {
    id: data.steamid,
    name: data.personaname,
    avatar: secure(data.avatarmedium ?? data.avatar),
    online,
    platform: null,
    seen: data.lastlogoff ? new Date(data.lastlogoff * SECOND).toISOString() : null,
    game: data.gameextrainfo
      ? { name: data.gameextrainfo, image: icons.get(String(data.gameid)) ?? coverOf(data.gameid) }
      : null,
  };
}

function reader(key) {
  const id = mark(key);
  const keep = (name, life, work) => network.remember(`${id}:${name}`, life, work);
  return {
    account: (name) =>
      keep(`name:${name.toLowerCase()}`, DAY, async () => {
        const { response } = await get(key, "ISteamUser/ResolveVanityURL/v1", { vanityurl: name });
        if (response?.success !== 1) throw new ReaderError("missing");
        return response.steamid;
      }),
    summaries: (ids) =>
      keep(`players:${ids.join()}`, 50 * SECOND, async () => {
        const parts = [];
        for (let start = 0; start < ids.length; start += 100) parts.push(ids.slice(start, start + 100));
        const answers = await Promise.all(
          parts.map((part) => get(key, "ISteamUser/GetPlayerSummaries/v2", { steamids: part.join(",") })),
        );
        return answers.flatMap(({ response }) => response?.players ?? []);
      }),
    friends: (player) =>
      keep(`friends:${player}`, HOUR, async () => {
        const query = { steamid: player, relationship: "friend" };
        const { friendslist } = await get(key, "ISteamUser/GetFriendList/v1", query, "denied");
        return (friendslist?.friends ?? []).map(({ steamid }) => steamid);
      }),
    badges: (player) =>
      keep(
        `badges:${player}`,
        HOUR,
        async () => (await get(key, "IPlayerService/GetBadges/v1", { steamid: player }, "denied")).response,
      ),
    owned: (player) =>
      keep(`games:${player}`, 10 * MINUTE, async () => {
        const query = { steamid: player, include_appinfo: 1, include_played_free_games: 1 };
        return (await get(key, "IPlayerService/GetOwnedGames/v1", query, "denied")).response?.games ?? null;
      }),
    recent: (player) =>
      keep(
        `recent:${player}`,
        10 * MINUTE,
        async () =>
          (await get(key, "IPlayerService/GetRecentlyPlayedGames/v1", { steamid: player }, "denied")).response?.games ??
          [],
      ),
  };
}

const sum = (games, field) => games.reduce((total, game) => total + (game[field] ?? 0), 0);

function levelOf(badges) {
  if (!Number.isFinite(badges?.player_level)) return null;
  const gained = (badges.player_xp ?? 0) - (badges.player_xp_needed_current_level ?? 0);
  const whole = gained + (badges.player_xp_needed_to_level_up ?? 0);
  return { level: badges.player_level, progress: whole > 0 ? Math.floor((100 * gained) / whole) : null };
}

async function peopleFrom(read, player, names, icons) {
  const friends = (await orNothing(read.friends(player))) ?? [];
  const known = friends.length > 0 ? await read.summaries(friends) : [];
  if (isAll(names)) {
    const online = inOrder(known.map((person) => personOf(person, icons)).filter((person) => person.online));
    return { online: online.length, list: online.slice(0, MAX_PEOPLE), unknown: [] };
  }
  // A name can be the one friends see, a SteamID or the one from the address of the profile.
  const unknown = [];
  const ids = await Promise.all(
    names.map(async (given) => {
      const name = partOf(given);
      if (isId(name)) return name;
      const friend = known.find(({ personaname }) => personaname?.toLowerCase() === name.toLowerCase());
      return friend?.steamid ?? orNothing(read.account(name));
    }),
  );
  names.forEach((name, index) => !ids[index] && unknown.push(name));
  const chosen = [...new Set(ids.filter(Boolean))];
  const people = chosen.length > 0 ? (await read.summaries(chosen)).map((person) => personOf(person, icons)) : [];
  return { online: people.filter(({ online }) => online).length, list: inOrder(people), unknown };
}

export async function readSteam({ key, player, friends, games }) {
  if (typeof key !== "string" || !key.trim()) throw new ReaderError("key");
  const read = reader(key.trim());
  const given = partOf(player);
  if (!given) throw new ReaderError("missing");
  const account = isId(given) ? given : await read.account(given);
  const [[profile], badges, owned] = await Promise.all([
    read.summaries([account]),
    orNothing(read.badges(account)),
    orNothing(read.owned(account)),
  ]);
  if (!profile) throw new ReaderError("missing");

  const count = gamesWanted(games);
  const icons = new Map((owned ?? []).map((game) => [String(game.appid), iconOf(game.appid, game.img_icon_url)]));
  const names = listOf(friends);
  let played = (owned ?? [])
    .filter((game) => game.rtime_last_played > 0)
    .sort((a, b) => b.rtime_last_played - a.rtime_last_played);
  if (played.length === 0 && count > 0) played = (await orNothing(read.recent(account))) ?? [];
  const people = names.length > 0 ? await peopleFrom(read, account, names, icons) : null;
  return {
    player: personOf(profile, icons),
    level: levelOf(badges),
    library: owned
      ? { games: owned.length, minutes: sum(owned, "playtime_forever"), recentMinutes: sum(owned, "playtime_2weeks") }
      : null,
    games: played.slice(0, count).map((game) => ({
      name: game.name,
      image: iconOf(game.appid, game.img_icon_url),
      minutes: game.playtime_forever ?? 0,
      last: game.rtime_last_played ? new Date(game.rtime_last_played * SECOND).toISOString() : null,
    })),
    people,
  };
}
