import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
const { getServiceWidget } = vi.hoisted(() => ({ getServiceWidget: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));

import { forget, playerOf, readBattlenet } from "./client";
import battlenetProxyHandler from "./proxy";
import widget from "./widget";

import { expectWidgetConfigShape } from "test-utils/widget-config";

const client = { clientId: "id", clientSecret: "very-secret" };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status });

let calls;
let answers;
function network(url, options) {
  const { host, pathname, searchParams } = new URL(url);
  calls.push({ url: String(url), options });
  const special = Object.entries(answers).find(([part]) => `${host}${pathname}`.includes(part));
  if (special) return special[1](searchParams);
  if (host === "oauth.battle.net") return json({ access_token: "token", expires_in: 86399 });
  expect(options.headers.Authorization).toBe("Bearer token");
  if (pathname.endsWith("/character-media")) return json({ assets: [{ key: "avatar", value: "https://p/a.jpg" }] });
  if (pathname.endsWith("/mythic-keystone-profile"))
    return json({
      current_mythic_rating: { rating: 2100.6 },
      current_period: {
        best_runs: [
          { dungeon: { name: "Low" }, keystone_level: 5, completed_timestamp: 1700000000000 },
          { dungeon: { name: "High" }, keystone_level: 12, completed_timestamp: 1700000000000 },
        ],
      },
    });
  if (pathname.startsWith("/profile/wow/character/burning-legion/")) {
    expect(searchParams.get("namespace")).toBe("profile-eu");
    return json({
      name: pathname.endsWith("/alt") ? "Alt" : "Thrall",
      level: 80,
      character_class: { name: "Shaman" },
      active_spec: { name: "Elemental" },
      guild: { name: "Horde" },
      equipped_item_level: 640,
      achievement_points: 12345,
      last_login_timestamp: 1700000000000,
    });
  }
  if (pathname === "/d3/profile/Name-1234/")
    return json({
      battleTag: "Name#1234",
      paragonLevel: 800,
      paragonLevelSeason: 300,
      kills: { elites: 5000 },
      guildName: "",
      lastUpdated: 1700000000,
      heroes: [
        { name: "Old", class: "monk", level: 70, "last-updated": 1600000000 },
        { name: "New", class: "wizard", level: 60, "last-updated": 1700000000 },
      ],
    });
  if (pathname === "/sc2/profile/2/1/77")
    return json({
      summary: { displayName: "Zerg", portrait: "https://p/z.jpg", totalAchievementPoints: 900 },
      career: { current1v1LeagueName: "GOLD", totalCareerGames: 1500, totalGamesThisSeason: 20 },
    });
  if (pathname === "/sc2/legacy/profile/2/1/77/matches")
    return json({ matches: [{ map: "Oceanborn", type: "1v1", decision: "Win", date: 1700000000 }] });
  return json({ code: 404 }, 404);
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
    vi.fn(async (url, options) => network(url, options)),
  );
});

describe("Battle.net", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("knows the game from the way a player is written", () => {
    expect(playerOf("Thrall-Burning Legion")).toMatchObject({ game: "wow", path: "burning-legion/thrall" });
    expect(playerOf("Żubr-Kael'thas")).toMatchObject({ path: `kaelthas/${encodeURIComponent("żubr")}` });
    expect(playerOf("https://worldofwarcraft.blizzard.com/en-gb/character/us/area-52/Name/")).toMatchObject({
      game: "wow",
      region: "us",
      path: "area-52/name",
    });
    expect(playerOf("Name#1234")).toEqual({ game: "d3", path: "Name-1234" });
    expect(playerOf("https://eu.diablo3.blizzard.com/en-us/profile/Name-1234/")).toEqual({
      game: "d3",
      path: "Name-1234",
    });
    expect(playerOf("https://starcraft2.blizzard.com/en-us/profile/2/1/77")).toEqual({ game: "sc2", path: "2/1/77" });
    expect(playerOf("Thrall")).toBeNull();
    expect(playerOf(undefined)).toBeNull();
  });

  it("shows a character of World of Warcraft", async () => {
    const data = await readBattlenet({
      ...client,
      player: "Thrall-Burning Legion",
      friends: "Alt-Burning Legion, Gone-Nowhere",
    });
    expect(data.game).toBe("wow");
    expect(data.player).toMatchObject({ name: "Thrall", clan: "Horde", kind: "Elemental Shaman", level: 80 });
    expect(data.numbers).toEqual({ level: 80, itemLevel: 640, achievements: 12345, mythic: 2101 });
    expect(data.games.map(({ name, key }) => [name, key])).toEqual([
      ["High", 12],
      ["Low", 5],
    ]);
    expect(data.people.list.map(({ name }) => name)).toEqual(["Alt"]);
    expect(data.people.unknown).toEqual(["Gone-Nowhere"]);
  });

  it("shows Diablo III and StarCraft II", async () => {
    const diablo = await readBattlenet({ ...client, player: "Name#1234" });
    expect(diablo).toMatchObject({ game: "d3", numbers: { paragon: 800, season: 300, elites: 5000, heroes: 2 } });
    expect(diablo.games.map(({ name }) => name)).toEqual(["New", "Old"]);
    const starcraft = await readBattlenet({ ...client, player: "2/1/77" });
    expect(starcraft).toMatchObject({
      game: "sc2",
      numbers: { league: "GOLD", matches: 1500, seasonMatches: 20, points: 900 },
    });
    expect(starcraft.games).toEqual([
      { name: "Oceanborn", last: "2023-11-14T22:13:20.000Z", kind: "1v1", result: "Win" },
    ]);
  });

  it("signs in once and never puts the secret into an address", async () => {
    await readBattlenet({ ...client, player: "Name#1234" });
    await readBattlenet({ ...client, player: "2/1/77" });
    expect(calls.filter(({ url }) => url.includes("oauth"))).toHaveLength(1);
    expect(calls.some(({ url }) => url.includes("very-secret") || url.includes("token="))).toBe(false);
  });

  it("names the reason", async () => {
    expect(await reasonOf(readBattlenet({ player: "Name#1234" }))).toBe("key");
    expect(await reasonOf(readBattlenet({ ...client, player: "Name" }))).toBe("missing");
    expect(await reasonOf(readBattlenet({ ...client, player: "No#1" }))).toBe("missing");
    answers = { "oauth.battle.net": () => json({ error: "invalid_client" }, 401) };
    forget();
    expect(await reasonOf(readBattlenet({ ...client, player: "Name#1234" }))).toBe("key");
    const res = { status: vi.fn(() => res), json: vi.fn(() => res) };
    getServiceWidget.mockResolvedValue({ type: "battlenet", ...client, player: "Name#1234" });
    await battlenetProxyHandler({ query: { group: "a", service: "b", index: 0 } }, res);
    expect(res.json).toHaveBeenCalledWith({ problem: "key" });
  });
});
