import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
const { getServiceWidget } = vi.hoisted(() => ({ getServiceWidget: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));

import { forget, nameOf, readRiot } from "./client";
import proxyHandler from "./proxy";
import widget from "./widget";

import createMockRes from "test-utils/create-mock-res";
import { expectWidgetConfigShape } from "test-utils/widget-config";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status });
const reasonOf = (promise) =>
  promise.then(
    () => null,
    (error) => error.reason,
  );
let calls;
let answers;

beforeEach(() => {
  forget();
  calls = [];
  answers = {};
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, options) => {
      calls.push(String(url));
      const special = Object.entries(answers).find(([part]) => String(url).includes(part));
      return special ? special[1]() : network(new URL(url), options);
    }),
  );
});

const KEY = "RGAPI-secret";
const match = (win, more) => ({
  info: {
    queueId: 420,
    gameMode: "CLASSIC",
    gameEndTimestamp: 1766600000000,
    participants: [
      { puuid: "x" },
      { puuid: "p-owner", championName: "Ahri", kills: 7, deaths: 2, assists: 9, win, ...more },
    ],
  },
});
function network({ host, pathname }, options) {
  if (host.startsWith("ddragon")) return json(["16.1.1", "15.1.1"]);
  expect(options.headers["X-Riot-Token"]).toBe(KEY);
  const last = decodeURIComponent(pathname.split("/").at(-1));
  if (pathname.includes("by-riot-id")) {
    const name = decodeURIComponent(pathname.split("/").at(-2));
    return ["Owner", "Mate"].includes(name)
      ? json({ puuid: `p-${name.toLowerCase()}`, gameName: name, tagLine: last })
      : json({}, 404);
  }
  if (pathname.includes("/summoners/")) return json({ profileIconId: 0, summonerLevel: 123 });
  if (pathname.includes("/entries/"))
    return json([
      { queueType: "RANKED_SOLO_5x5", tier: "GOLD", rank: "II", leaguePoints: 45, wins: 30, losses: 10 },
      { queueType: "RANKED_FLEX_SR", tier: "MASTER", rank: "I", leaguePoints: 1, wins: 0, losses: 0 },
    ]);
  if (pathname.includes("active-games")) return last === "p-mate" ? json({ gameQueueConfigId: 450 }) : json({}, 404);
  if (pathname.endsWith("/ids")) return json(["M_1", "M_2"]);
  if (last === "M_1") return json(match(true));
  if (last === "M_2") return json(match(false, { gameEndedInEarlySurrender: true }));
  throw new Error(`unexpected ${pathname}`);
}

describe("Riot", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("understands a Riot ID", () => {
    expect(nameOf(" Some Name #EUNE ")).toEqual({ name: "Some Name", tag: "EUNE" });
    expect(nameOf("NoTag")).toBeNull();
  });

  it("shows the rank and the last matches", async () => {
    const data = await readRiot({ key: KEY, player: "Owner#EUNE" });
    expect(data.player).toMatchObject({
      name: "Owner",
      online: null,
      avatar: "https://ddragon.leagueoflegends.com/cdn/16.1.1/img/profileicon/0.png",
      game: null,
    });
    expect(data.numbers).toEqual({ rank: "Gold II", lp: 45, winRate: 75, level: 123, flex: "Master", matches: 40 });
    expect(data.games.map(({ name, result, queue }) => [name, result, queue])).toEqual([
      ["Ahri", "win", "Solo/Duo"],
      ["Ahri", "remake", "Solo/Duo"],
    ]);
    expect(calls.some((call) => call.startsWith("https://europe.api.riotgames.com/riot/account"))).toBe(true);
    expect(calls.some((call) => call.startsWith("https://eun1.api.riotgames.com/lol/summoner"))).toBe(true);
    expect(JSON.stringify(data)).not.toContain(KEY);
  });

  it("asks the right servers for Oceania", async () => {
    await readRiot({ key: KEY, player: "Owner#OCE", region: "oc1" });
    expect(calls.some((call) => call.startsWith("https://asia.api.riotgames.com/riot/account"))).toBe(true);
    expect(calls.some((call) => call.startsWith("https://sea.api.riotgames.com/lol/match"))).toBe(true);
  });

  it("shows friends in a match", async () => {
    const { people } = await readRiot({ key: KEY, player: "Owner#EUNE", friends: "Mate#1, Nobody#1, bad", games: 0 });
    expect(people.list).toMatchObject([
      { name: "Mate", online: true, platform: "ARAM", game: { name: "League of Legends" }, rank: "Gold II · 45 LP" },
    ]);
    expect(people.unknown).toEqual(["Nobody#1", "bad"]);
    expect(calls.some((call) => call.includes("/match/"))).toBe(false);
  });

  it("works for somebody without a rank and a key without live matches", async () => {
    answers = { "/entries/": () => json([]), "active-games": () => json({}, 403), ddragon: () => json({}, 500) };
    const data = await readRiot({ key: KEY, player: "Owner#EUNE" });
    expect(data.numbers).toMatchObject({ rank: null, winRate: null, level: 123 });
    expect(data.player.avatar).toBeNull();
  });

  it("names the reason", async () => {
    expect(await reasonOf(readRiot({ player: "Owner#1" }))).toBe("key");
    expect(await reasonOf(readRiot({ key: KEY, player: "Owner" }))).toBe("missing");
    expect(await reasonOf(readRiot({ key: KEY, player: "Nobody#1" }))).toBe("missing");
    answers = { "by-riot-id": () => json({}, 403) };
    expect(await reasonOf(readRiot({ key: KEY, player: "Owner#1" }))).toBe("key");
  });

  it("answers the tile with a reason, not with an error", async () => {
    getServiceWidget.mockResolvedValue({ key: "" });
    const res = createMockRes();
    await proxyHandler({ query: { group: "g", service: "s", index: 0 } }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ problem: "key" });
  });
});
