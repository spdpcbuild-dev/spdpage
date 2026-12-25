// A small reader of public profiles on GOG (https://www.gog.com/u/name). They need no key. It only reads.
import {
  createNetwork,
  gamesWanted,
  listOf,
  MINUTE,
  orNothing,
  ReaderError,
  SECOND,
  secure,
} from "spdpage/gaming/reader";

const network = createNetwork();
export const { forget } = network;

// Takes the name or the address of the profile.
export function nameOf(value) {
  const text = String(value ?? "").trim();
  const [, name] = /gog\.com\/(?:[a-z-]+\/)?u\/([^/?#]+)/i.exec(text) ?? [];
  try {
    return name ? decodeURIComponent(name) : text;
  } catch {
    return name;
  }
}

// The page of the profile holds its data as a line of a script; the end of the data is where it can be read.
export function profileIn(page) {
  const [, rest] = /window\.profilesData\.profileUser\s*=\s*(\{[^\n]*)/.exec(page) ?? [];
  for (let end = rest?.indexOf("}"); end >= 0; end = rest.indexOf("}", end + 1)) {
    try {
      return JSON.parse(rest.slice(0, end + 1));
    } catch {
      // the brace was inside
    }
  }
  return null;
}

async function ask(path) {
  const response = await network.ask(`https://www.gog.com/u/${path}`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; SPDpage)", "Accept-Language": "en" },
  });
  if (response.status === 404) throw new ReaderError("missing");
  if (!response.ok) throw new ReaderError("denied");
  return response;
}

const keep = (name, work) => network.remember(name.toLowerCase(), 15 * MINUTE, work);
const profile = (name) =>
  keep(`profile:${name}`, async () => {
    const found = profileIn(await (await ask(encodeURIComponent(name))).text());
    if (!found) throw new ReaderError("missing");
    return found;
  });
const played = (name) =>
  keep(`played:${name}`, async () => {
    const query = "games/stats?sort=recent_playtime&order=desc&page=1";
    const answer = await (await ask(`${encodeURIComponent(name)}/${query}`)).json().catch(() => null);
    return answer?._embedded?.items ?? [];
  });

const numberOf = (value) => (Number.isFinite(Number(value ?? NaN)) ? Number(value) : null);
function timeOf(value) {
  if (!value) return null;
  const time = new Date(/^\d+$/.test(value) ? Number(value) * SECOND : value);
  return Number.isNaN(time.getTime()) ? null : time.toISOString();
}

function gameOf({ game, stats }, id) {
  const own = stats?.[id] ?? Object.values(stats ?? {})[0];
  return {
    name: game.title,
    image: secure(game.image?.replace(/^\/\//, "https://")),
    last: timeOf(own?.lastSession),
    minutes: numberOf(own?.playtime),
  };
}

async function read(name) {
  const user = await profile(name);
  const games = ((await orNothing(played(name))) ?? [])
    .filter(({ game }) => game?.title)
    .map((item) => gameOf(item, user.userId))
    .filter(({ last, minutes }) => last || minutes > 0)
    .sort((a, b) => String(b.last ?? "").localeCompare(String(a.last ?? "")));
  return {
    user,
    games,
    person: {
      id: user.userId ?? name,
      name: user.username ?? name,
      avatar: secure((user.avatars?.medium_2x ?? user.avatar)?.replace(/^\/\//, "https://")),
      online: null, // GOG does not tell who is online
      seen: games[0]?.last ?? null,
      game: null,
    },
  };
}

export async function readGog({ player, friends, games }) {
  const name = nameOf(player);
  if (!name) throw new ReaderError("missing");
  const own = await read(name);
  const names = listOf(friends);
  const others = await Promise.all(names.map((friend) => orNothing(read(nameOf(friend)))));
  const { stats } = own.user;
  return {
    player: own.person,
    numbers: {
      games: numberOf(stats?.games_owned),
      played: numberOf(stats?.hours_played),
      achievements: numberOf(stats?.achievements),
    },
    games: own.games.slice(0, gamesWanted(games)),
    people:
      names.length > 0
        ? {
            list: others
              .filter(Boolean)
              .map(({ person }) => person)
              .sort((a, b) => String(b.seen ?? "").localeCompare(String(a.seen ?? ""))),
            unknown: names.filter((friend, index) => !others[index]),
          }
        : null,
  };
}
