import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
const { getServiceWidget } = vi.hoisted(() => ({ getServiceWidget: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));

import { forget, partOf, readSteam } from "./client";
import steamProxyHandler from "./proxy";
import widget from "./widget";

import { expectWidgetConfigShape } from "test-utils/widget-config";

const KEY = "A".repeat(32);
const ME = "76561190000000001";
const ADA = "76561190000000002";
const BEN = "76561190000000003";
const json = (data, status = 200) => new Response(JSON.stringify(data), { status });
const people = {
  [ME]: { steamid: ME, personaname: "Owner", avatarmedium: "http://p/1.jpg", personastate: 0, lastlogoff: 1700000000 },
  [ADA]: { steamid: ADA, personaname: "Ada", personastate: 1 },
  [BEN]: { steamid: BEN, personaname: "Ben", personastate: 3, gameextrainfo: "Star Garden", gameid: "10" },
};

let calls;
let answers;
function network(url) {
  const { origin, pathname, searchParams } = new URL(url);
  expect(origin).toBe("https://api.steampowered.com");
  calls.push(pathname);
  const special = Object.entries(answers).find(([part]) => pathname.includes(part));
  if (special) return special[1](searchParams);
  if (pathname.includes("ResolveVanityURL"))
    return json({
      response: searchParams.get("vanityurl") === "owner" ? { success: 1, steamid: ME } : { success: 42 },
    });
  if (pathname.includes("GetPlayerSummaries"))
    return json({
      response: {
        players: searchParams
          .get("steamids")
          .split(",")
          .map((id) => people[id])
          .filter(Boolean),
      },
    });
  if (pathname.includes("GetFriendList"))
    return json({ friendslist: { friends: [{ steamid: ADA }, { steamid: BEN }] } });
  if (pathname.includes("GetBadges"))
    return json({
      response: {
        player_level: 12,
        player_xp: 1300,
        player_xp_needed_current_level: 1200,
        player_xp_needed_to_level_up: 100,
      },
    });
  if (pathname.includes("GetOwnedGames"))
    return json({
      response: {
        games: [
          { appid: 10, name: "Star Garden", img_icon_url: "abc", playtime_forever: 120, rtime_last_played: 1700000000 },
          { appid: 20, name: "Deep Rally", playtime_forever: 60, playtime_2weeks: 30, rtime_last_played: 1750000000 },
          { appid: 30, name: "Unplayed", playtime_forever: 0, rtime_last_played: 0 },
        ],
      },
    });
  throw new Error(`unexpected ${pathname}`);
}
const reasonOf = (promise) =>
  promise.then(
    () => null,
    (error) => error.reason,
  );

beforeEach(() => {
  forget();
  calls = [];
  answers = {};
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) => network(url)),
  );
});

describe("Steam", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("understands a SteamID, a name and an address", () => {
    expect(partOf(` ${ME} `)).toBe(ME);
    expect(partOf("https://steamcommunity.com/id/owner/")).toBe("owner");
    expect(partOf(`steamcommunity.com/profiles/${ME}?l=polish`)).toBe(ME);
    expect(partOf(undefined)).toBe("");
  });

  it("shows the player, numbers and recent games", async () => {
    const data = await readSteam({ key: KEY, player: "https://steamcommunity.com/id/owner" });
    expect(data.player).toMatchObject({ name: "Owner", online: false, avatar: "https://p/1.jpg", game: null });
    expect(data.player.seen).toBe("2023-11-14T22:13:20.000Z");
    expect(data.level).toEqual({ level: 12, progress: 50 });
    expect(data.library).toEqual({ games: 3, minutes: 180, recentMinutes: 30 });
    expect(data.games.map(({ name }) => name)).toEqual(["Deep Rally", "Star Garden"]);
    expect(data.games[1].image).toContain("/apps/10/abc.jpg");
    expect(data.people).toBeNull();
    expect(JSON.stringify(data)).not.toContain(KEY);
  });

  it("lists friends online, those who play first", async () => {
    const { people: found } = await readSteam({ key: KEY, player: ME, friends: "all" });
    expect(found.list.map(({ name }) => name)).toEqual(["Ben", "Ada"]);
    expect(found.list[0].game).toMatchObject({ name: "Star Garden", image: expect.stringContaining("abc.jpg") });
    expect(found.online).toBe(2);
  });

  it("finds chosen people by the name friends see", async () => {
    const { people: found } = await readSteam({ key: KEY, player: ME, friends: `ada, ${BEN}, Nobody` });
    expect(found.list).toHaveLength(2);
    expect(found.unknown).toEqual(["Nobody"]);
  });

  it("copes with a private profile", async () => {
    answers = {
      GetBadges: () => json({ response: {} }),
      GetOwnedGames: () => json({ response: {} }),
      GetRecentlyPlayedGames: () => json({ response: {} }),
      GetFriendList: () => json({}, 401),
    };
    const data = await readSteam({ key: KEY, player: ME, friends: "all" });
    expect(data).toMatchObject({ level: null, library: null, games: [], people: { online: 0, list: [] } });
  });

  it("answers many browsers with one set of questions", async () => {
    await Promise.all([readSteam({ key: KEY, player: ME }), readSteam({ key: KEY, player: ME })]);
    expect(calls.filter((path) => path.includes("GetPlayerSummaries"))).toHaveLength(1);
  });

  it("names the reason", async () => {
    expect(await reasonOf(readSteam({ player: ME }))).toBe("key");
    expect(await reasonOf(readSteam({ key: KEY }))).toBe("missing");
    expect(await reasonOf(readSteam({ key: KEY, player: "nobody" }))).toBe("missing");
    answers = { GetPlayerSummaries: () => json({}, 403) };
    expect(await reasonOf(readSteam({ key: KEY, player: ME }))).toBe("key");
    const res = { status: vi.fn(() => res), json: vi.fn(() => res) };
    getServiceWidget.mockResolvedValue({ type: "steam", key: KEY, player: ME });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error(KEY)));
    await steamProxyHandler({ query: { group: "a", service: "b", index: 0 } }, res);
    expect(res.json).toHaveBeenCalledWith({ problem: "down" });
  });
});
