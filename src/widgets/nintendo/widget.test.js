import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
const { getServiceWidget } = vi.hoisted(() => ({ getServiceWidget: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));

import { addressOf, forget, readNintendo } from "./client";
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

const ID = "0123456789abcdef";
const PUBLIC = `https://nxapi-presence.fancy.org.uk/api/presence/${ID}`;
const game = { name: "Kart", imageUri: "https://p/kart.jpg", totalPlayTime: 605, firstPlayedAt: 1700000000 };
const playing = {
  friend: { name: "Owner", imageUri: "https://p/o.jpg", presence: { state: "ONLINE", updatedAt: 1766600000, game } },
  title: { since: "2026-12-25T10:00:00.000Z" },
};
function network({ pathname }) {
  if (pathname.endsWith(ID)) return json(playing);
  if (pathname.endsWith("/presence"))
    return json({ state: "OFFLINE", updatedAt: 1766600000, logoutAt: 1766500000, game: {} });
  return json({}, 404);
}

describe("Nintendo Switch", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("understands an address and a number", () => {
    expect(addressOf(ID.toUpperCase())).toBe(PUBLIC);
    expect(addressOf("http://switch.lan:1234/presence")).toBe("http://switch.lan:1234/presence");
    expect(addressOf("file:///etc/passwd")).toBeNull();
    expect(addressOf("nothing")).toBeNull();
  });

  it("shows the game from the public server", async () => {
    const data = await readNintendo({ url: ID });
    expect(data.player).toMatchObject({
      name: "Owner",
      online: true,
      game: { name: "Kart", image: "https://p/kart.jpg" },
    });
    expect(data.numbers).toEqual({ played: 605, first: "2023-11-14T22:13:20.000Z", since: "2026-12-25T10:00:00.000Z" });
    expect(JSON.stringify(data)).not.toContain(ID);
  });

  it("shows a presence of an own server and others", async () => {
    const own = "http://switch.lan/presence";
    const data = await readNintendo({ url: own, friends: `${ID}, http://switch.lan/secret` });
    expect(data.player).toMatchObject({ name: "Nintendo Switch", online: false, seen: "2025-12-23T14:26:40.000Z" });
    expect(data.numbers).toBeNull();
    expect(data.people).toMatchObject({ list: [{ name: "Owner" }], unknown: ["…cret"] });
  });

  it("names the reason", async () => {
    expect(await reasonOf(readNintendo({}))).toBe("address");
    expect(await reasonOf(readNintendo({ url: "http://switch.lan/other" }))).toBe("missing");
    answers = { "switch.lan": () => json({ hello: 1 }) };
    expect(await reasonOf(readNintendo({ url: "http://switch.lan/x" }))).toBe("address");
    answers = { "switch.lan": () => json({}, 401) };
    expect(await reasonOf(readNintendo({ url: "http://switch.lan/y" }))).toBe("denied");
  });

  it("answers the tile with a reason, not with an error", async () => {
    getServiceWidget.mockResolvedValue({ url: "" });
    const res = createMockRes();
    await proxyHandler({ query: { group: "g", service: "s", index: 0 } }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ problem: "address" });
  });
});
