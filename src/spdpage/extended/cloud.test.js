import { createServer } from "http";

import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { forget, readers } from "./readers";

const HASH = "a".repeat(40);
let answer;
const seen = [];
const server = createServer((req, res) => {
  let body = "";
  req.on("data", (part) => (body += part));
  req.on("end", () => {
    const asked = { url: decodeURIComponent(req.url.replaceAll("+", " ")), headers: req.headers, body };
    seen.push(asked);
    const said = answer(asked);
    if (typeof said === "number") return res.writeHead(said).end();
    if (Buffer.isBuffer(said)) return res.writeHead(200, { "Content-Type": "image/jpeg" }).end(said);
    return res.end(JSON.stringify(said));
  });
});
let url;

beforeEach(async () => {
  if (!server.listening) await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${server.address().port}`;
  seen.length = 0;
  forget();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 31, 12) });
});
afterEach(() => vi.useRealTimers());
afterAll(() => server.close());

describe("PhotoPrism", () => {
  const photo = (UID, Year, more) => ({ UID, Hash: HASH, Year, Type: "image", ...more });
  let photos;
  let sessions;
  beforeEach(() => {
    sessions = 0;
    answer = ({ url: path }) => {
      if (path === "/api/v1/session") {
        sessions += 1;
        return { access_token: `t${sessions}`, config: { previewToken: `p${sessions}` } };
      }
      return path.includes("order=random") ? [photo("r", 2001, { Type: "video" })] : photos;
    };
  });
  const widget = () => ({ type: "photoprism", url, username: "u", password: "p" });

  it("shows photos of this day in earlier years, one of each year first", async () => {
    photos = [photo("now", 2026), photo("a", 2024), photo("b", 2024), photo("c", 2020), photo("no", -1)];
    const data = await readers.photoprism.read(widget());
    expect(data.random).toBeUndefined();
    expect(data.photos.map(({ id, year }) => [id, year])).toEqual([
      ["a", 2024],
      ["c", 2020],
      ["b", 2024],
    ]);
    expect(seen[1].url).toContain("q=day:31 month:12");
    expect(seen[1].url).toContain("public=true"); // private photos stay out
    expect(seen[1].headers.authorization).toBe("Bearer t1");
  });

  it("shows random ones on a day without them, in the same session", async () => {
    photos = [photo("now", 2026)];
    expect(await readers.photoprism.read(widget())).toEqual({
      photos: [{ id: "r", image: HASH, year: 2001, film: true }],
      random: true,
    });
    expect(sessions).toBe(1);
  });

  it("opens the session anew, once, when many pictures are refused together", async () => {
    const usual = answer;
    answer = (asked) => {
      if (!asked.url.startsWith("/api/v1/t/")) return usual(asked);
      return asked.url === `/api/v1/t/${HASH}/p2/tile_500` ? Buffer.from("x") : 403;
    };
    const found = await Promise.all([1, 2, 3].map(() => readers.photoprism.image(widget(), HASH)));
    expect(found.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(sessions).toBe(2);
    expect(readers.photoprism.images.test("../x")).toBe(false);
  });

  it("says that a wrong password was refused", async () => {
    answer = () => 401;
    await expect(readers.photoprism.read(widget())).rejects.toMatchObject({ reason: "key" });
  });
});

describe("Nextcloud", () => {
  const widget = (more) => ({ type: "nextcloud", url, username: "u", password: "p", ...more });
  const file = { activity_id: 5, subject: "You changed a.txt", datetime: "2026-12-31T10:00:00+00:00" };

  it("reads changes in files and the calendar of the account, also beside the token", async () => {
    answer = ({ url: path }) =>
      path.includes("/activity/")
        ? {
            ocs: {
              data: [
                { ...file, link: "javascript:alert(1)" },
                { ...file, activity_id: 4, link: "https://x/f" },
              ],
            },
          }
        : {
            ocs: {
              data: {
                events: [
                  { uri: "b", start: 1800000000, summary: "Later", location: "Home" },
                  { uri: "a", start: 1799000000, summary: null, location: null, calendarAppUrl: "https://x/c" },
                ],
              },
            },
          };
    const data = await readers.nextcloud.read(widget({ key: "token" }));
    expect(data.files.map(({ id, href }) => [id, href])).toEqual([
      [5, null],
      [4, "https://x/f"],
    ]);
    expect(data.events).toMatchObject([
      { name: null, when: 1799000000000, href: "https://x/c" },
      { name: "Later", about: "Home" },
    ]);
    expect(seen[0].headers).toMatchObject({ authorization: "Basic dTpw", "ocs-apirequest": "true" });
  });

  it("asks nothing without an account", async () => {
    expect(await readers.nextcloud.read({ type: "nextcloud", url, key: "token" })).toEqual({ account: false });
    expect(seen).toHaveLength(0);
  });

  it("does without the calendar of an older Nextcloud and with no changes at all", async () => {
    answer = ({ url: path }) => (path.includes("/activity/") ? 304 : 404);
    expect(await readers.nextcloud.read(widget())).toEqual({ account: true, files: [], events: [] });
    forget();
    answer = () => 401;
    await expect(readers.nextcloud.read(widget())).rejects.toMatchObject({ reason: "key" });
  });
});
