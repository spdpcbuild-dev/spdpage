import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
const { getServiceWidget } = vi.hoisted(() => ({ getServiceWidget: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));

import { forget, nameOf, profileIn, readGog } from "./client";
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

const user = {
  username: "Owner",
  userId: "5",
  avatar: "//images.gog.com/a};.jpg",
  stats: { games_owned: "33", achievements: 15, hours_played: 8 },
};
const page = (data) =>
  new Response(`<script>\n window.profilesData.profileUser = ${JSON.stringify(data)}; window.x = {};\n</script>`);
const item = (title, stats) => ({ game: { id: "1", title, image: "https://p/g.png" }, stats });
function network({ pathname }) {
  if (pathname === "/u/Owner") return page(user);
  if (pathname === "/u/Mate") return page({ username: "Mate", userId: "6" });
  if (pathname.startsWith("/u/Owner/games"))
    return json({
      _embedded: {
        items: [
          item("Never", []),
          item("Older", { 5: { playtime: 90, lastSession: "2026-11-01T10:00:00+00:00" } }),
          item("Newer", { 5: { playtime: 30, lastSession: 1797000000 } }),
        ],
      },
    });
  if (pathname.startsWith("/u/Mate/games")) return json({}, 403);
  return new Response("", { status: 404 });
}

describe("GOG", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("understands a name and an address", () => {
    expect(nameOf(" Owner ")).toBe("Owner");
    expect(nameOf("https://www.gog.com/en/u/Some%20One/games")).toBe("Some One");
    expect(nameOf("https://www.gog.com/u/bad%")).toBe("bad%");
  });

  it("finds the data in a page", async () => {
    expect(profileIn(await page(user).text())).toEqual(user);
    expect(profileIn("<html></html>")).toBeNull();
    expect(profileIn("window.profilesData.profileUser = {broken};")).toBeNull();
  });

  it("shows a public profile", async () => {
    const data = await readGog({ player: "Owner" });
    expect(data.player).toMatchObject({ name: "Owner", online: null, avatar: "https://images.gog.com/a};.jpg" });
    expect(data.numbers).toEqual({ games: 33, played: 8, achievements: 15 });
    expect(data.games.map(({ name, minutes }) => [name, minutes])).toEqual([
      ["Newer", 30],
      ["Older", 90],
    ]);
  });

  it("copes with hidden games of friends", async () => {
    const { people } = await readGog({ player: "Owner", friends: "Mate, Nobody" });
    expect(people).toMatchObject({ list: [{ name: "Mate", seen: null }], unknown: ["Nobody"] });
  });

  it("names the reason", async () => {
    expect(await reasonOf(readGog({}))).toBe("missing");
    expect(await reasonOf(readGog({ player: "Nobody" }))).toBe("missing");
    answers = { "/u/Owner": () => new Response("<html></html>") };
    expect(await reasonOf(readGog({ player: "Owner" }))).toBe("missing");
    forget();
    answers = { "/u/Owner": () => new Response("", { status: 403 }) };
    expect(await reasonOf(readGog({ player: "Owner" }))).toBe("denied");
  });

  it("answers the tile with a reason, not with an error", async () => {
    getServiceWidget.mockResolvedValue({});
    const res = createMockRes();
    await proxyHandler({ query: { group: "g", service: "s", index: 0 } }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ problem: "missing" });
  });
});
