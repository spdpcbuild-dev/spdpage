// Reads what is played on a Nintendo Switch from an nxapi presence server (https://github.com/samuelthomas2774/nxapi).
// Nintendo has no public API; the server, ours or a public one, does the talking. The tile only reads.
import { createNetwork, listOf, mark, MINUTE, orNothing, ReaderError, SECOND, secure } from "spdpage/gaming/reader";

const PUBLIC = "https://nxapi-presence.fancy.org.uk/api/presence/";

const network = createNetwork();
export const { forget } = network;

// Takes the whole address or only the number of the user for the public server.
export function addressOf(value) {
  const text = String(value ?? "").trim();
  if (/^[0-9a-f]{16}$/i.test(text)) return `${PUBLIC}${text.toLowerCase()}`;
  try {
    const { protocol, href } = new URL(text);
    if (["http:", "https:"].includes(protocol)) return href;
  } catch {
    // not an address
  }
  return null;
}

const presenceOf = (address) =>
  network.remember(mark(address), MINUTE, async () => {
    const response = await network.ask(address, {
      headers: { Accept: "application/json", "User-Agent": "SPDpage (+https://github.com/spdpcbuild-dev/spdpage)" },
    });
    if (response.status === 404) throw new ReaderError("missing");
    if (!response.ok) throw new ReaderError("denied");
    const answer = await response.json().catch(() => null);
    const friend = answer?.friend ?? answer;
    const presence = friend?.presence ?? friend;
    if (typeof presence?.state !== "string") throw new ReaderError("address");
    return { friend, presence, title: answer.title ?? null };
  });

const time = (seconds) => (seconds > 0 ? new Date(seconds * SECOND).toISOString() : null);

function personOf({ friend, presence }, id) {
  const online = ["ONLINE", "PLAYING"].includes(presence.state);
  const game = online && presence.game?.name ? presence.game : null;
  return {
    id,
    name: friend.name ?? "Nintendo Switch",
    avatar: secure(friend.imageUri),
    online: online || presence.state === "INACTIVE",
    seen: online ? null : time(presence.logoutAt || presence.updatedAt),
    game: game && { name: game.name, image: secure(game.imageUri) },
  };
}

export async function readNintendo({ url, friends }) {
  const address = addressOf(url);
  if (!address) throw new ReaderError("address");
  const own = await presenceOf(address);
  const names = listOf(friends);
  const others = await Promise.all(
    names.map(async (name, index) => {
      const place = addressOf(name);
      const found = place && (await orNothing(presenceOf(place)).catch(() => null));
      return found ? personOf(found, String(index)) : null;
    }),
  );
  const player = personOf(own, "own");
  const { game } = own.presence;
  return {
    player,
    numbers: player.game
      ? {
          played: game.totalPlayTime ?? null, // minutes, rounded by Nintendo to 5
          first: time(game.firstPlayedAt),
          since: own.title?.since ?? null,
        }
      : null,
    games: [],
    people:
      names.length > 0
        ? { list: others.filter(Boolean), unknown: names.filter((name, index) => !others[index]).map(shortOf) }
        : null,
  };
}

// The address may hold a secret, so a page gets only its end.
function shortOf(name) {
  return `…${name.slice(-4)}`;
}
