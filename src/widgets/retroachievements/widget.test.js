import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
const { getServiceWidget } = vi.hoisted(() => ({ getServiceWidget: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));

import { forget, readRetroAchievements } from "./client";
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
const now = new Date();
const text = (date) => date.toISOString().slice(0, 19).replace("T", " ");
const played = {
  owner: [
    {
      Title: "Quest",
      ConsoleName: "SNES",
      ImageIcon: "/Images/1.png",
      LastPlayed: "2026-01-02 03:04:05",
      NumPossibleAchievements: "40",
      NumAchieved: 12,
      NumAchievedHardcore: "10",
    },
    { Title: "Empty", LastPlayed: "", NumPossibleAchievements: 0 },
  ],
  mate: [{ Title: "Race", ConsoleName: "N64", LastPlayed: text(now) }],
};
function network({ pathname, searchParams }) {
  expect(searchParams.get("y")).toBe(KEY);
  const name = searchParams.get("u")?.toLowerCase();
  if (pathname.includes("UsersIFollow")) return json({ Results: [{ User: "Mate" }] });
  if (!played[name]) return json([], 404);
  if (pathname.includes("Summary"))
    return json({
      ID: 1,
      User: "Owner",
      UserPic: "/UserPic/Owner.png",
      TotalPoints: "500",
      Rank: 77,
      TotalSoftcorePoints: 0,
    });
  if (pathname.includes("Awards")) return json({ MasteryAwardsCount: 3, BeatenHardcoreAwardsCount: 4 });
  if (pathname.includes("Profile")) return json({ User: "Mate", UserPic: "/UserPic/Mate.png" });
  if (pathname.includes("RecentlyPlayed")) return json(played[name]);
  throw new Error(`unexpected ${pathname}`);
}

describe("RetroAchievements", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("shows a player with the last games", async () => {
    const data = await readRetroAchievements({ key: KEY, player: "Owner" });
    expect(data.player).toMatchObject({
      name: "Owner",
      avatar: "https://media.retroachievements.org/UserPic/Owner.png",
      online: null,
      seen: "2026-01-02T03:04:05.000Z",
      game: null,
    });
    expect(data.numbers).toEqual({ points: 500, rank: 77, mastered: 3, beaten: 4, softcore: 0, truePoints: null });
    expect(data.games.map(({ name, detail }) => [name, detail])).toEqual([
      ["Quest", "12/40"],
      ["Empty", null],
    ]);
    expect(data.people).toBeNull();
    expect(JSON.stringify(data)).not.toContain(KEY);
  });

  it("sees who has just played", async () => {
    const { people } = await readRetroAchievements({ key: KEY, player: "Owner", friends: "all" });
    expect(people.list).toMatchObject([{ name: "Mate", online: true, platform: "N64", game: { name: "Race" } }]);
    expect(
      (await readRetroAchievements({ key: KEY, player: "Owner", friends: "Mate, Nobody", games: 0 })).people.unknown,
    ).toEqual(["Nobody"]);
  });

  it("names the reason", async () => {
    expect(await reasonOf(readRetroAchievements({ player: "Owner" }))).toBe("key");
    expect(await reasonOf(readRetroAchievements({ key: KEY }))).toBe("missing");
    expect(await reasonOf(readRetroAchievements({ key: KEY, player: "Nobody" }))).toBe("missing");
    answers = { Summary: () => json({}, 401) };
    expect(await reasonOf(readRetroAchievements({ key: KEY, player: "Owner" }))).toBe("key");
  });

  it("answers the tile with a reason, not with an error", async () => {
    getServiceWidget.mockResolvedValue({ key: "" });
    const res = createMockRes();
    await proxyHandler({ query: { group: "g", service: "s", index: 0 } }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ problem: "key" });
  });
});
