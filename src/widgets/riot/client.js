// A small reader of the official Riot Games API (https://developer.riotgames.com) for League of Legends. It only reads.
import {
  createNetwork,
  DAY,
  gamesWanted,
  HOUR,
  listOf,
  mark,
  MINUTE,
  orNothing,
  ReaderError,
} from "spdpage/gaming/reader";

// Accounts and matches live on servers of a whole part of the world.
const parts = {
  europe: ["eun1", "euw1", "tr1", "ru", "me1"],
  americas: ["na1", "br1", "la1", "la2"],
  asia: ["kr", "jp1"],
  sea: ["oc1", "sg2", "tw2", "vn2"],
};
const partOf = (region) => Object.keys(parts).find((part) => parts[part].includes(region));
const queues = {
  400: "Normal",
  420: "Solo/Duo",
  430: "Normal",
  440: "Flex",
  450: "ARAM",
  480: "Swiftplay",
  490: "Quickplay",
  1700: "Arena",
};
const PICTURES = "https://ddragon.leagueoflegends.com";
const GAME = "League of Legends";

const network = createNetwork();
export const { forget } = network;

function reader(key, region) {
  const matches = partOf(region);
  const accounts = matches === "sea" ? "asia" : matches;
  const keep = (name, life, work) => network.remember(`${mark(key)}:${region}:${name}`, life, work);
  const get = async (host, path) => {
    const response = await network.ask(`https://${host}.api.riotgames.com/${path}`, {
      headers: { "X-Riot-Token": key },
    });
    if (response.status === 401 || response.status === 403) throw new ReaderError("key");
    if (response.status === 404) throw new ReaderError("missing");
    if (!response.ok) throw new ReaderError("denied");
    return response.json();
  };
  return {
    account: (name, tag) =>
      keep(`account:${name}#${tag}`.toLowerCase(), DAY, () =>
        get(accounts, `riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`),
      ),
    summoner: (id) => keep(`summoner:${id}`, HOUR, () => get(region, `lol/summoner/v4/summoners/by-puuid/${id}`)),
    leagues: (id) => keep(`leagues:${id}`, 10 * MINUTE, () => get(region, `lol/league/v4/entries/by-puuid/${id}`)),
    // 404 means that nobody plays; some keys may not ask at all (403), which is no reason to blame the key.
    active: (id) =>
      keep(`active:${id}`, 2 * MINUTE, () =>
        get(region, `lol/spectator/v5/active-games/by-summoner/${id}`).catch((error) => {
          if (["missing", "denied", "key"].includes(error.reason)) return null;
          throw error;
        }),
      ),
    ids: (id, count) =>
      keep(`ids:${id}:${count}`, 5 * MINUTE, () =>
        get(matches, `lol/match/v5/matches/by-puuid/${id}/ids?start=0&count=${count}`),
      ),
    // A finished match never changes, and only one row of it is needed.
    match: (id, match) =>
      keep(`match:${id}:${match}`, DAY, async () => {
        const { info } = await get(matches, `lol/match/v5/matches/${match}`);
        const mine = info.participants.find(({ puuid }) => puuid === id);
        return {
          champion: mine?.championName ?? "?",
          kills: mine?.kills ?? 0,
          deaths: mine?.deaths ?? 0,
          assists: mine?.assists ?? 0,
          result: mine?.gameEndedInEarlySurrender ? "remake" : mine?.win ? "win" : "loss",
          queue: queues[info.queueId] ?? info.gameMode,
          last: new Date(info.gameEndTimestamp ?? info.gameCreation).toISOString(),
        };
      }),
  };
}

// The pictures have the number of the game's version in their address.
const versionOf = () =>
  network
    .remember("version", DAY, async () => {
      const response = await network.ask(`${PICTURES}/api/versions.json`);
      return response.ok ? (await response.json())[0] : null;
    })
    .catch(() => null);

export function nameOf(value) {
  const [, name, tag] = /^(.+?)\s*#\s*([^#]+)$/.exec(String(value ?? "").trim()) ?? [];
  return name ? { name, tag } : null;
}

const word = (text) => text.charAt(0) + text.slice(1).toLowerCase();
const solitary = ["MASTER", "GRANDMASTER", "CHALLENGER"]; // leagues without divisions
const rankOf = (entries, queue) => {
  const entry = (entries ?? []).find(({ queueType }) => queueType === queue);
  if (!entry?.tier) return null;
  const { tier, rank, leaguePoints, wins, losses } = entry;
  return {
    name: solitary.includes(tier) ? word(tier) : `${word(tier)} ${rank}`,
    points: leaguePoints,
    wins,
    losses,
  };
};
const SOLO = "RANKED_SOLO_5x5";
const FLEX = "RANKED_FLEX_SR";

async function personOf(read, account, version) {
  const id = account.puuid;
  const [summoner, leagues, active] = await Promise.all([
    orNothing(read.summoner(id)),
    orNothing(read.leagues(id)),
    read.active(id),
  ]);
  const icon = summoner?.profileIconId;
  const solo = rankOf(leagues, SOLO);
  return {
    person: {
      id,
      name: account.gameName,
      avatar: version && icon !== undefined ? `${PICTURES}/cdn/${version}/img/profileicon/${icon}.png` : null,
      online: active ? true : null, // Riot tells who is in a match, not who is online
      seen: null,
      platform: active ? (queues[active.gameQueueConfigId] ?? null) : null,
      game: active ? { name: GAME, image: null } : null,
      rank: solo ? `${solo.name} · ${solo.points} LP` : null,
    },
    level: summoner?.summonerLevel ?? null,
    solo,
    flex: rankOf(leagues, FLEX),
  };
}

export async function readRiot({ key, player, region, friends, games }) {
  if (typeof key !== "string" || !key.trim()) throw new ReaderError("key");
  const wanted = nameOf(player);
  if (!wanted) throw new ReaderError("missing");
  const read = reader(key.trim(), partOf(region) ? region : "eun1");
  const [account, version] = await Promise.all([read.account(wanted.name, wanted.tag), versionOf()]);
  const { person, level, solo, flex } = await personOf(read, account, version);
  const count = gamesWanted(games);
  const ids = count > 0 ? ((await orNothing(read.ids(account.puuid, count))) ?? []) : [];
  const matches = (await Promise.all(ids.map((id) => orNothing(read.match(account.puuid, id))))).filter(Boolean);
  const names = listOf(friends);
  const list = [];
  const unknown = [];
  // One after another: a free key allows only 20 questions a second.
  for (const name of names) {
    const friend = nameOf(name);
    const found = friend && (await orNothing(read.account(friend.name, friend.tag)));
    if (found) list.push((await personOf(read, found, version)).person);
    else unknown.push(name);
  }
  return {
    player: { ...person, seen: matches[0]?.last ?? null },
    numbers: {
      rank: solo?.name ?? null,
      lp: solo?.points ?? null,
      winRate: solo && solo.wins + solo.losses > 0 ? (100 * solo.wins) / (solo.wins + solo.losses) : null,
      level,
      flex: flex?.name ?? null,
      matches: solo ? solo.wins + solo.losses : null,
    },
    games: matches.map((match) => ({
      ...match,
      name: match.champion,
      image: version ? `${PICTURES}/cdn/${version}/img/champion/${match.champion}.png` : null,
    })),
    people: names.length > 0 ? { list: list.sort((a, b) => Boolean(b.game) - Boolean(a.game)), unknown } : null,
  };
}
