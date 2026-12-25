// A small reader of the official RetroAchievements API (https://api-docs.retroachievements.org). It only reads.
import {
  createNetwork,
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
} from "spdpage/gaming/reader";

const PICTURES = "https://media.retroachievements.org";
const PLAYING = 10 * MINUTE; // the site does not tell who plays now, only when a game was played last

const network = createNetwork();
export const { forget } = network;

const picture = (path) => (typeof path === "string" && path.startsWith("/") ? `${PICTURES}${path}` : null);
const numberOf = (value) => (value === null || value === undefined || value === "" ? null : Number(value));
// "2026-12-24 20:15:00" is the time in UTC.
const timeOf = (text) => {
  const time = new Date(`${String(text ?? "").replace(" ", "T")}Z`);
  return Number.isNaN(time.getTime()) ? null : time.toISOString();
};

function reader(key) {
  const get = (method, query, life = 5 * MINUTE) => {
    const id = `${mark(key)}:${method}:${new URLSearchParams(query)}`.toLowerCase();
    return network.remember(id, life, async () => {
      const url = `https://retroachievements.org/API/API_${method}.php`;
      const response = await network.ask(`${url}?${new URLSearchParams({ ...query, y: key })}`, {
        headers: { "User-Agent": "SPDpage" },
      });
      if (response.status === 401 || response.status === 403) throw new ReaderError("key");
      if (response.status === 404) throw new ReaderError("missing");
      const answer = await response.json().catch(() => null);
      if (!response.ok || !answer) throw new ReaderError("denied");
      return answer;
    });
  };
  return {
    summary: async (name) => {
      const answer = await get("GetUserSummary", { u: name, g: 0, a: 0 });
      if (!answer.UserPic && !answer.ID) throw new ReaderError("missing");
      return answer;
    },
    profile: async (name) => {
      const answer = await get("GetUserProfile", { u: name }, HOUR);
      if (!answer.User) throw new ReaderError("missing");
      return answer;
    },
    played: async (name, count) => {
      const answer = await get("GetUserRecentlyPlayedGames", { u: name, c: count });
      return Array.isArray(answer) ? answer : [];
    },
    awards: (name) => get("GetUserAwards", { u: name }, HOUR),
    followed: async () => (await get("GetUsersIFollow", { c: MAX_PEOPLE }, HOUR)).Results ?? [],
  };
}

function gameOf(game) {
  const total = numberOf(game.AchievementsTotal ?? game.NumPossibleAchievements);
  const won = Math.max(Number(game.NumAchieved) || 0, Number(game.NumAchievedHardcore) || 0);
  return {
    name: game.Title,
    system: game.ConsoleName ?? null,
    image: picture(game.ImageIcon),
    last: timeOf(game.LastPlayed),
    detail: total > 0 ? `${won}/${total}` : null,
  };
}

function personOf(name, avatar, latest) {
  const playing = latest?.last && Date.now() - new Date(latest.last).getTime() < PLAYING;
  return {
    id: name,
    name,
    avatar,
    online: playing ? true : null,
    seen: latest?.last ?? null,
    platform: playing ? latest.system : null,
    game: playing ? { name: latest.name, image: latest.image } : null,
  };
}

export async function readRetroAchievements({ key, player, friends, games }) {
  if (typeof key !== "string" || !key.trim()) throw new ReaderError("key");
  const name = String(player ?? "").trim();
  if (!name) throw new ReaderError("missing");
  const read = reader(key.trim());
  const names = listOf(friends);
  const count = gamesWanted(games);
  const [summary, played, awards] = await Promise.all([
    read.summary(name),
    orNothing(read.played(name, Math.max(1, count))),
    orNothing(read.awards(name)),
  ]);
  const everyone = isAll(names) ? ((await orNothing(read.followed())) ?? []).map(({ User }) => User) : names;
  const people = await Promise.all(
    everyone.map(async (friend) => {
      const profile = await orNothing(read.profile(friend));
      if (!profile) return null;
      const [latest] = (await orNothing(read.played(friend, 1))) ?? [];
      return personOf(profile.User, picture(profile.UserPic), latest && gameOf(latest));
    }),
  );
  const list = (played ?? []).map(gameOf);
  return {
    player: personOf(summary.User ?? name, picture(summary.UserPic), list[0]),
    numbers: {
      points: numberOf(summary.TotalPoints),
      rank: numberOf(summary.Rank) || null,
      mastered: numberOf(awards?.MasteryAwardsCount),
      beaten: numberOf(awards?.BeatenHardcoreAwardsCount),
      softcore: numberOf(summary.TotalSoftcorePoints),
      truePoints: numberOf(summary.TotalTruePoints),
    },
    games: list.slice(0, count),
    people:
      names.length > 0
        ? { list: inOrder(people.filter(Boolean)), unknown: everyone.filter((friend, index) => !people[index]) }
        : null,
  };
}
