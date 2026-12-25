import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
const { getServiceWidget } = vi.hoisted(() => ({ getServiceWidget: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));

import { forget, partOf, readWargaming } from "./client";
import wargamingProxyHandler from "./proxy";
import widget from "./widget";

import { expectWidgetConfigShape } from "test-utils/widget-config";

const KEY = "a".repeat(32);
const json = (data, status = 200) => new Response(JSON.stringify(data), { status });
const ok = (data) => json({ status: "ok", data });
const refused = (message) => json({ status: "error", error: { code: 407, message } });
const block = { battles: 1000, wins: 540, damage_dealt: 1500000, frags: 900, survived_battles: 300 };
const accounts = {
  500: { nickname: "Owner", global_rating: 6000, leveling_tier: 15, last_battle_time: 1700000000 },
  600: { nickname: "Mate", last_battle_time: 1710000000 },
};
const vehicles = [
  { battles: 300, wins: 150, id: 1, last: 1600000000 },
  { battles: 20, wins: 15, id: 2, last: 1700000000 },
  { battles: 0, wins: 0, id: 3, last: 0 },
];

let calls;
let answers;
function network(url) {
  const { host, pathname, searchParams } = new URL(url);
  calls.push(`${host}${pathname}`);
  const special = Object.entries(answers).find(([part]) => pathname.includes(part));
  if (special) return special[1](searchParams);
  const game = pathname.split("/")[1];
  const name = game === "wows" ? "pvp" : "all";
  const id = game === "wows" ? "ship_id" : "tank_id";
  if (pathname.includes("account/list")) {
    const found = Object.entries(accounts).find(
      ([, { nickname }]) => nickname.toLowerCase() === searchParams.get("search").toLowerCase(),
    );
    return ok(found ? [{ account_id: Number(found[0]), nickname: found[1].nickname }] : []);
  }
  if (pathname.includes("account/info"))
    return ok(
      Object.fromEntries(
        searchParams
          .get("account_id")
          .split(",")
          .map((key) => [
            key,
            accounts[key] ? { account_id: Number(key), ...accounts[key], statistics: { [name]: block } } : null,
          ]),
      ),
    );
  if (pathname.includes("clans/accountinfo")) return ok({ 500: { clan: { tag: "SPD" } } });
  if (pathname.includes("/stats"))
    return ok({
      500: vehicles.map((item) => ({
        [id]: item.id,
        [name]: { battles: item.battles, wins: item.wins },
        ...(game === "wot" ? {} : { last_battle_time: item.last }),
      })),
    });
  if (pathname.includes("encyclopedia"))
    return ok({
      1: { name: "One", tier: 8, images: { big_icon: "http://p/1.png", small: "http://p/s1.png" } },
      2: { name: "Two" },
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

describe("Wargaming", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("understands a nickname and an address", () => {
    expect(partOf(" Nick_1 ")).toEqual({ name: "Nick_1" });
    expect(partOf("https://worldoftanks.eu/en/community/accounts/500-Owner/")).toEqual({ id: "500" });
  });

  it("shows World of Tanks with the tanks played most", async () => {
    const data = await readWargaming({ key: KEY, player: "owner" });
    expect(data.player).toMatchObject({ name: "Owner", clan: "SPD", online: null, seen: "2023-11-14T22:13:20.000Z" });
    expect(data.numbers).toEqual({ battles: 1000, wins: 54, damage: 1500, frags: 0.9, survived: 30, rating: 6000 });
    expect(data.recent).toBe(false);
    expect(data.games.map(({ name, battles, winRate }) => [name, battles, winRate])).toEqual([
      ["One", 300, 50],
      ["Two", 20, 75],
    ]);
    expect(data.games[0].image).toBe("https://p/1.png");
    expect(calls.every((call) => call.startsWith("api.worldoftanks.eu/wot/"))).toBe(true);
    expect(JSON.stringify(data)).not.toContain(KEY);
  });

  it("shows Warships of another region with those played recently", async () => {
    const data = await readWargaming({ key: KEY, player: "Owner", game: "wows", region: "com" });
    expect(data.numbers.rating).toBe(15);
    expect(data.recent).toBe(true);
    expect(data.games.map(({ name }) => name)).toEqual(["Two", "One"]);
    expect(calls.every((call) => call.startsWith("api.worldofwarships.com/wows/"))).toBe(true);
  });

  it("lists friends and says which names are wrong", async () => {
    const { people } = await readWargaming({ key: KEY, player: "Owner", friends: "Mate, Nobody", games: 0 });
    expect(people.list.map(({ name }) => name)).toEqual(["Mate"]);
    expect(people.unknown).toEqual(["Nobody"]);
    expect(calls.some((call) => call.includes("/stats"))).toBe(false);
  });

  it("copes with a hidden profile", async () => {
    answers = {
      "account/info": () => ok({ 500: { account_id: 500, nickname: "Owner", hidden_profile: true, statistics: null } }),
      "/stats": () => ok({ 500: null }),
    };
    expect(await readWargaming({ key: KEY, player: "Owner", game: "wows" })).toMatchObject({
      numbers: null,
      games: [],
    });
  });

  it("names the reason", async () => {
    expect(await reasonOf(readWargaming({ player: "Owner" }))).toBe("key");
    expect(await reasonOf(readWargaming({ key: KEY }))).toBe("missing");
    expect(await reasonOf(readWargaming({ key: KEY, player: "Nobody" }))).toBe("missing");
    for (const [message, reason] of [
      ["INVALID_APPLICATION_ID", "key"],
      ["INVALID_IP_ADDRESS", "address"],
      ["REQUEST_LIMIT_EXCEEDED", "limit"],
      ["SOURCE_NOT_AVAILABLE", "down"],
      ["SOMETHING_ELSE", "denied"],
    ]) {
      forget();
      answers = { "account/list": () => refused(message) };
      expect(await reasonOf(readWargaming({ key: KEY, player: "Owner" }))).toBe(reason);
    }
  });

  it("answers the tile without the key", async () => {
    const res = { status: vi.fn(() => res), json: vi.fn(() => res) };
    getServiceWidget.mockResolvedValue({ type: "wargaming", key: KEY, player: "Owner" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error(KEY)));
    await wargamingProxyHandler({ query: { group: "a", service: "b", index: 0 } }, res);
    expect(res.json).toHaveBeenCalledWith({ problem: "down" });
  });
});
