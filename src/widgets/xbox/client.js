// A small reader of Xbox through OpenXBL (https://xbl.io), an unofficial gateway to Xbox Live. It only reads.
// A free key allows 150 questions an hour; one tile asks about 50, no matter how many browsers are open.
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
  secure,
} from "spdpage/gaming/reader";

const BASE = "https://xbl.io/api/v2";
const platforms = {
  XboxOne: "Xbox One",
  XboxSeries: "Xbox Series",
  Scarlett: "Xbox Series",
  Xbox360: "Xbox 360",
  Win32: "PC",
  WindowsOneCore: "PC",
  PC: "PC",
  iOS: "iOS",
  Android: "Android",
};

const network = createNetwork();
export const { forget } = network;

// The old address of the pictures has no certificate; its twin does.
const picture = (url) => secure(url)?.replace("://images-eds.xboxlive.com/", "://images-eds-ssl.xboxlive.com/") ?? null;
const numberOf = (value) => (Number.isFinite(Number(value ?? NaN)) ? Number(value) : null);

function reader(key) {
  const keep = (name, life, work) => network.remember(`${mark(key)}:${name}`, life, work);
  const ask = async (path, body) => {
    const response = await network.ask(`${BASE}/${path}`, {
      headers: { "X-Authorization": key, Accept: "application/json", "Content-Type": "application/json" },
      ...(body && { method: "POST", body: JSON.stringify(body) }),
    });
    if (response.status === 401 || response.status === 403) throw new ReaderError("key");
    if (response.status === 404) throw new ReaderError("missing");
    const answer = await response.json().catch(() => null);
    if (/invalid api key/i.test(answer?.message ?? answer?.error ?? "")) throw new ReaderError("key");
    if (!response.ok || !answer) throw new ReaderError("denied");
    const content = answer.content ?? answer;
    if (content.limitType) throw new ReaderError("limit"); // Xbox Live itself asks for a pause with status 200
    return content;
  };
  return {
    account: () => keep("account", HOUR, async () => (await ask("account")).profileUsers?.[0]),
    search: (name) =>
      keep(`search:${name.toLowerCase()}`, HOUR, async () => {
        const found = (await ask(`search/${encodeURIComponent(name)}`)).people ?? [];
        return found.find(({ gamertag }) => gamertag?.toLowerCase() === name.toLowerCase()) ?? null;
      }),
    presence: (id) =>
      keep(`presence:${id}`, 3 * MINUTE, async () => {
        const answer = await ask(`${id}/presence`);
        return Array.isArray(answer) ? answer[0] : answer;
      }),
    friends: () => keep("friends", 3 * MINUTE, async () => (await ask("friends")).people ?? []),
    titles: (id) => keep(`titles:${id}`, 15 * MINUTE, () => ask(`player/titleHistory/${id}`)),
    minutes: (id, titles) =>
      keep(`minutes:${id}:${titles.join()}`, 15 * MINUTE, async () => {
        const stats = titles.map((titleId) => ({ name: "MinutesPlayed", titleId }));
        const lists = (await ask("player/stats", { xuids: [id], stats })).statlistscollection ?? [];
        return Object.fromEntries(
          lists.flatMap((list) => list.stats ?? []).map((stat) => [String(stat.titleid), numberOf(stat.value)]),
        );
      }),
  };
}

const settingsOf = (user) => Object.fromEntries((user?.settings ?? []).map(({ id, value }) => [id, value]));

function friendOf(person) {
  const online = person.presenceState === "Online";
  const playing = online && (person.presenceDetails ?? []).find((detail) => detail.IsPrimary && detail.IsGame);
  return {
    id: String(person.xuid),
    name: person.gamertag ?? person.displayName,
    avatar: picture(person.displayPicRaw),
    online,
    seen: person.lastSeenDateTimeUtc ?? null,
    platform: playing ? (platforms[playing.Device] ?? null) : null,
    game: playing ? { name: playing.TitleName ?? playing.PresenceText, image: null } : null,
  };
}

// The names of the games come from the history, since the presence may name an app such as the dashboard.
function statusOf(presence, titles) {
  const active = (presence?.devices ?? []).flatMap((device) =>
    (device.titles ?? []).map((title) => ({ ...title, device: device.type })),
  );
  const isGame = (title) => titles.find(({ titleId, type }) => String(titleId) === String(title.id) && type === "Game");
  const playing = active.find((title) => title.state !== "Inactive" && isGame(title));
  return {
    online: presence?.state ? presence.state !== "Offline" : null,
    seen: presence?.lastSeen?.timestamp ?? null,
    platform: playing ? (platforms[playing.device] ?? null) : null,
    game: playing ? { name: playing.name, image: picture(isGame(playing).displayImage) } : null,
  };
}

export async function readXbox({ key, player, friends, games }) {
  if (typeof key !== "string" || !key.trim()) throw new ReaderError("key");
  const read = reader(key.trim());
  const wanted = String(player ?? "").trim();
  let owner;
  if (wanted) {
    const found = await read.search(wanted);
    if (!found) throw new ReaderError("missing");
    owner = { id: found.xuid, name: found.gamertag, avatar: found.displayPicRaw, score: found.gamerScore };
  } else {
    const user = await read.account();
    if (!user) throw new ReaderError("missing");
    const { Gamertag, GameDisplayPicRaw, Gamerscore } = settingsOf(user);
    owner = { id: user.id, name: Gamertag, avatar: GameDisplayPicRaw, score: Gamerscore };
  }
  const names = listOf(friends);
  const [presence, history, everyone] = await Promise.all([
    orNothing(read.presence(owner.id)),
    orNothing(read.titles(owner.id)),
    names.length > 0 ? orNothing(read.friends()) : null,
  ]);
  const titles = (history?.titles ?? []).filter(({ type }) => type === "Game");
  const last = (title) => title.titleHistory?.lastTimePlayed ?? "";
  const recent = titles
    .filter(last)
    .sort((a, b) => last(b).localeCompare(last(a)))
    .slice(0, gamesWanted(games));
  // Hours are an addition: a tile without them is still a good tile.
  const minutes =
    recent.length > 0
      ? await read
          .minutes(
            owner.id,
            recent.map(({ titleId }) => String(titleId)),
          )
          .catch(() => ({}))
      : {};
  const people = (everyone ?? []).map(friendOf);
  const wants = names.map((name) => name.toLowerCase());
  const chosen = isAll(names) ? people : people.filter(({ name }) => wants.includes(name?.toLowerCase()));
  return {
    player: { name: owner.name, avatar: picture(owner.avatar), ...statusOf(presence, history?.titles ?? []) },
    numbers: {
      score: numberOf(owner.score),
      achievements:
        history?.achievementSummary?.totalAchievementsUnlocked ??
        (history ? titles.reduce((sum, { achievement }) => sum + (achievement?.currentAchievements ?? 0), 0) : null),
      games: history ? titles.length : null,
      friendsOnline: everyone ? people.filter(({ online }) => online).length : null,
    },
    games: recent.map((title) => ({
      name: title.name,
      image: picture(title.displayImage),
      last: last(title),
      minutes: minutes[title.titleId] ?? null,
    })),
    people: everyone
      ? {
          list: inOrder(chosen).slice(0, MAX_PEOPLE),
          unknown: isAll(names)
            ? []
            : names.filter((name) => !people.some((person) => person.name?.toLowerCase() === name.toLowerCase())),
        }
      : null,
  };
}
