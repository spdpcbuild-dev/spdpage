import { mkdtempSync, readFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { beforeEach, describe, expect, it, vi } from "vitest";

const folder = vi.hoisted(() => ({ path: "" }));
vi.mock("utils/config/config", async () => {
  folder.path = mkdtempSync(join(tmpdir(), "psn-"));
  return { CONF_DIR: folder.path };
});
vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
const { getServiceWidget } = vi.hoisted(() => ({ getServiceWidget: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));

import { listOf } from "spdpage/gaming/reader";

import { expectWidgetConfigShape } from "test-utils/widget-config";

import { forget, minutesOf, readPsn } from "./client";
import psnProxyHandler from "./proxy";
import widget from "./widget";

const KEY = "k".repeat(64);
const json = (data, status = 200) => new Response(JSON.stringify(data), { status });
const redirect = (query) =>
  new Response(null, { status: 302, headers: { location: `com.scee.psxandroid.scecompcall://redirect?${query}` } });
const players = {
  1: { onlineId: "Owner", isPlus: true, avatars: [{ size: "m", url: "http://pictures.example/1.png" }] },
  2: { onlineId: "Bea", isPlus: false, avatars: [] },
  3: { onlineId: "Adam", isPlus: false, avatars: [] },
};
const playing = {
  primaryPlatformInfo: { onlineStatus: "online", platform: "PS5" },
  gameTitleInfoList: [
    { titleName: "Star Garden", launchPlatform: "PS5", conceptIconUrl: "https://pictures.example/g.png" },
  ],
};
const away = {
  primaryPlatformInfo: { onlineStatus: "offline", platform: "ps4", lastOnlineDate: "2026-01-01T10:00:00Z" },
};

let calls;
let answers;
function network(url, options) {
  const { host, pathname, searchParams } = new URL(url);
  calls.push({ path: pathname, url: String(url), options });
  const special = Object.entries(answers).find(([part]) => pathname.includes(part));
  if (special) return special[1](searchParams, options);
  if (pathname.endsWith("/authorize")) return redirect("code=v3.abc&cid=1");
  if (pathname.endsWith("/token"))
    return json({
      access_token: "access",
      refresh_token: "refresh",
      expires_in: 3600,
      refresh_token_expires_in: 5184000,
    });
  if (host.startsWith("dms.")) return json({ accountId: "1" });
  if (pathname.endsWith("/v2/internal/users/basicPresences"))
    return json({
      basicPresences: searchParams
        .get("accountIds")
        .split(",")
        .map((accountId) => ({
          accountId,
          ...(accountId === "2" ? playing : away),
        })),
    });
  if (pathname.endsWith("/basicPresences")) return json({ basicPresence: playing });
  if (pathname.endsWith("/profiles")) return json(players[pathname.split("/").at(-2)]);
  if (pathname.endsWith("/trophySummary"))
    return json({
      trophyLevel: "312",
      progress: 40,
      earnedTrophies: { platinum: 7, gold: 50, silver: 120, bronze: 600 },
    });
  if (pathname.endsWith("/titles"))
    return json({
      titles: ["Star Garden", "Deep Rally"].map((name) => ({
        name,
        imageUrl: "http://p/i.png",
        playDuration: "PT12H30M1S",
      })),
    });
  if (pathname.endsWith("/me/friends")) return json({ friends: ["2", "3"] });
  if (pathname.endsWith("/profile2")) {
    const id = Object.keys(players).find((item) => players[item].onlineId === pathname.split("/").at(-2));
    return id ? json({ profile: { accountId: id } }) : json({ error: {} }, 404);
  }
  throw new Error(`unexpected ${url}`);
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
  vi.useRealTimers();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, options) => network(url, options)),
  );
});

describe("PlayStation Network", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("shows the owner of the key", async () => {
    const data = await readPsn({ key: ` ${KEY} ` });
    expect(data.player).toMatchObject({
      name: "Owner",
      plus: true,
      online: true,
      platform: "PS5",
      avatar: "https://pictures.example/1.png",
      game: { name: "Star Garden" },
    });
    expect(data.trophies).toMatchObject({ level: 312, progress: 40, platinum: 7, total: 777 });
    expect(data.games).toHaveLength(2);
    expect(data.games[0]).toMatchObject({ name: "Star Garden", minutes: 750, image: "https://p/i.png" });
    expect(data.people).toBeNull();
    expect(data.keyDays).toBeGreaterThan(58);
    expect(JSON.stringify(data)).not.toContain(KEY);
    expect(readFileSync(join(folder.path, "spdpage", "psn.json"), "utf8")).not.toContain(KEY);
  });

  it("sends the key only to the sign-in page", async () => {
    await readPsn({ key: KEY, friends: "all" });
    const withKey = calls.filter(({ url, options }) => JSON.stringify([url, options]).includes(KEY));
    expect(withKey.map(({ path }) => path)).toEqual(["/api/authz/v3/oauth/authorize"]);
    expect(calls.every(({ options }) => ["GET", "POST", undefined].includes(options.method))).toBe(true);
    expect(calls.filter(({ options }) => options.method === "POST").map(({ path }) => path)).toEqual([
      "/api/authz/v3/oauth/token",
    ]);
  });

  it("lists named people, those who play first, and says which names are wrong", async () => {
    const { people } = await readPsn({ key: KEY, friends: "Adam, Bea, Nobody", games: 0 });
    expect(people.list.map(({ name, online }) => [name, online])).toEqual([
      ["Bea", true],
      ["Adam", false],
    ]);
    expect(people.online).toBe(1);
    expect(people.unknown).toEqual(["Nobody"]);
    expect(calls.some(({ path }) => path.endsWith("/titles"))).toBe(false);
  });

  it("asks for names only of friends online", async () => {
    const { people } = await readPsn({ key: KEY, friends: "all" });
    expect(people.list.map(({ name }) => name)).toEqual(["Bea"]);
    expect(calls.some(({ path }) => path.includes("/users/3/profiles"))).toBe(false);
  });

  it("shows another player and leaves out what they keep private", async () => {
    answers = { "/trophySummary": () => json({ error: {} }, 403), "/titles": () => json({ error: {} }, 403) };
    const data = await readPsn({ key: KEY, player: "Adam" });
    expect(data.player.name).toBe("Adam");
    expect(data.trophies).toBeNull();
    expect(data.games).toEqual([]);
    expect(await reasonOf(readPsn({ key: KEY, player: "Nobody" }))).toBe("missing");
  });

  it("answers many browsers with one set of questions", async () => {
    await Promise.all([readPsn({ key: KEY }), readPsn({ key: KEY }), readPsn({ key: KEY })]);
    const asked = calls.length;
    await readPsn({ key: KEY });
    expect(calls).toHaveLength(asked);
    expect(calls.filter(({ path }) => path.endsWith("/authorize"))).toHaveLength(1);
  });

  it("explains a key that has ended", async () => {
    answers = { "/authorize": () => redirect("error=login_required&error_code=4165") };
    expect(await reasonOf(readPsn({ key: KEY }))).toBe("key");
    expect(await reasonOf(readPsn({ key: "" }))).toBe("key");
  });

  it("renews the session once when it was closed", async () => {
    let refused = false;
    answers = {
      "/devices/accounts/me": () => {
        if (refused) return json({ accountId: "1" });
        refused = true;
        return json({}, 401);
      },
    };
    expect((await readPsn({ key: KEY })).player.name).toBe("Owner");
    expect(calls.filter(({ path }) => path.endsWith("/token"))).toHaveLength(2);
  });

  it("stops asking when PlayStation wants a pause and shows the last answer", async () => {
    await readPsn({ key: KEY });
    const start = Date.now();
    vi.useFakeTimers({ now: start + 2 * 60 * 1000 });
    answers = { "/basicPresences": () => json({}, 429) };
    expect((await readPsn({ key: KEY })).player.online).toBe(true);
    const asked = calls.length;
    vi.setSystemTime(start + 4 * 60 * 1000);
    expect((await readPsn({ key: KEY })).player.online).toBe(true);
    expect(calls).toHaveLength(asked);
  });

  it("tells the tile what is wrong without the key", async () => {
    const res = { status: vi.fn(() => res), json: vi.fn(() => res) };
    getServiceWidget.mockResolvedValue({ type: "psn", key: KEY });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error(KEY)));
    await psnProxyHandler({ query: { group: "a", service: "b", index: 0 } }, res);
    expect(res.json).toHaveBeenCalledWith({ problem: "down" });
  });

  it("reads lists and durations", () => {
    expect(listOf(" a, b ,,")).toEqual(["a", "b"]);
    expect(listOf(["a", 5])).toEqual(["a", "5"]);
    expect(listOf(undefined)).toEqual([]);
    expect(minutesOf("PT228H56M33S")).toBe(13736);
    expect(minutesOf("P1DT2H")).toBe(1560);
    expect(minutesOf("PT12.5S")).toBe(0);
    expect(minutesOf(undefined)).toBe(0);
  });
});
