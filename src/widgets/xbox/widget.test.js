import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
const { getServiceWidget } = vi.hoisted(() => ({ getServiceWidget: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));

import { forget, readXbox } from "./client";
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

const KEY = "secret-key";
const wrap = (content) => json({ content, code: 200 });
const title = (titleId, name, lastTimePlayed, more) => ({
  titleId,
  name,
  type: "Game",
  displayImage: "http://images-eds.xboxlive.com/image?url=a",
  achievement: { currentAchievements: 5 },
  titleHistory: { lastTimePlayed },
  ...more,
});
const history = {
  titles: [
    title("1", "Old", "2026-12-01T10:00:00Z"),
    title("2", "New", "2026-12-20T10:00:00Z"),
    title("3", "Video", "2026-12-24T10:00:00Z", { type: "App" }),
    title("4", "Never", undefined),
  ],
};
const people = [
  { xuid: "9", gamertag: "Zed", presenceState: "Offline", lastSeenDateTimeUtc: "2026-12-19T10:00:00Z" },
  {
    xuid: "8",
    gamertag: "Ann",
    presenceState: "Online",
    presenceDetails: [{ IsPrimary: true, IsGame: true, PresenceText: "Racing", Device: "Scarlett" }],
  },
  { xuid: "7", gamertag: "Bob", presenceState: "Online", presenceDetails: null },
];
function network({ pathname }, options) {
  expect(options.headers["X-Authorization"]).toBe(KEY);
  if (pathname.endsWith("/account"))
    return wrap({
      profileUsers: [
        {
          id: "10",
          settings: [
            { id: "Gamertag", value: "Owner" },
            { id: "Gamerscore", value: "3300" },
          ],
        },
      ],
    });
  if (pathname.endsWith("/10/presence"))
    return wrap([
      {
        xuid: "10",
        state: "Online",
        devices: [{ type: "Scarlett", titles: [{ id: "2", name: "New", state: "Active" }] }],
      },
    ]);
  if (pathname.endsWith("/presence"))
    return wrap([{ state: "Offline", lastSeen: { timestamp: "2026-12-18T10:00:00Z" } }]);
  if (pathname.includes("/titleHistory/")) return wrap(history);
  if (pathname.endsWith("/player/stats"))
    return wrap({
      statlistscollection: [{ stats: [{ titleid: "2", name: "MinutesPlayed", value: "70" }, { titleid: "1" }] }],
    });
  if (pathname.endsWith("/friends")) return wrap({ people });
  if (pathname.includes("/search/")) return wrap({ people: [{ xuid: "20", gamertag: "Other", gamerScore: "50" }] });
  throw new Error(`unexpected ${pathname}`);
}

describe("Xbox", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("shows the owner of the key", async () => {
    const data = await readXbox({ key: KEY, friends: "all" });
    expect(data.player).toMatchObject({ name: "Owner", online: true, platform: "Xbox Series", game: { name: "New" } });
    expect(data.numbers).toEqual({ score: 3300, achievements: 15, games: 3, friendsOnline: 2 });
    expect(data.games.map(({ name, minutes }) => [name, minutes])).toEqual([
      ["New", 70],
      ["Old", null],
    ]);
    expect(data.games[0].image).toBe("https://images-eds-ssl.xboxlive.com/image?url=a");
    expect(data.people.list.map(({ name }) => name)).toEqual(["Ann", "Bob", "Zed"]);
    expect(data.people.list[0]).toMatchObject({ platform: "Xbox Series", game: { name: "Racing" } });
    expect(JSON.stringify(data)).not.toContain(KEY);
  });

  it("asks little: a second look costs nothing", async () => {
    await readXbox({ key: KEY, friends: "all" });
    const before = calls.length;
    await readXbox({ key: KEY, friends: "all" });
    expect(before).toBe(5);
    expect(calls).toHaveLength(before);
  });

  it("shows another player and names unknown friends", async () => {
    const data = await readXbox({ key: KEY, player: "other", friends: "ann, Nobody" });
    expect(data.player).toMatchObject({ name: "Other", online: false, seen: "2026-12-18T10:00:00Z", game: null });
    expect(data.numbers.score).toBe(50);
    expect(data.people).toMatchObject({ list: [{ name: "Ann" }], unknown: ["Nobody"] });
  });

  it("lives without hours and with a hidden history", async () => {
    answers = { "player/stats": () => json({}, 400) };
    expect((await readXbox({ key: KEY })).games[0].minutes).toBeNull();
    forget();
    answers = { titleHistory: () => json({}, 404) };
    expect(await readXbox({ key: KEY })).toMatchObject({ games: [], numbers: { games: null, achievements: null } });
  });

  it("names the reason", async () => {
    expect(await reasonOf(readXbox({}))).toBe("key");
    expect(await reasonOf(readXbox({ key: KEY, player: "Nobody" }))).toBe("missing");
    for (const [answer, reason] of [
      [() => json({}, 401), "key"],
      [() => json({ message: "Invalid API Key." }), "key"],
      [() => wrap({ limitType: "Rate", maxRequests: 30 }), "limit"],
      [() => json({}, 429), "limit"],
      [() => json({}, 500), "down"],
      [() => wrap({ profileUsers: [] }), "missing"],
    ]) {
      forget();
      answers = { "/account": answer };
      expect(await reasonOf(readXbox({ key: KEY }))).toBe(reason);
    }
  });

  it("answers the tile with a reason, not with an error", async () => {
    getServiceWidget.mockResolvedValue({ key: "" });
    const res = createMockRes();
    await proxyHandler({ query: { group: "g", service: "s", index: 0 } }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ problem: "key" });
  });
});
