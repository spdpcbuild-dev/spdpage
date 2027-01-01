import { createServer } from "http";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
vi.mock("utils/config/service-helpers", () => ({ default: vi.fn() }));

import { forget, readDozzle } from "./client";
import widget from "./widget";

import { expectWidgetConfigShape } from "test-utils/widget-config";

const reasonOf = (promise) =>
  promise.then(
    () => null,
    (error) => error.reason,
  );
const containers = [
  {
    id: "a",
    name: "web",
    image: "ghcr.io/x/web:1",
    host: "h1",
    state: "running",
    stats: [{ cpu: 1 }, { cpu: 40, memoryUsage: 1000 }],
  },
  { id: "b", name: "db", image: "db", host: "h1", state: "running", health: "unhealthy", stats: [{ cpu: 5 }] },
  { id: "c", name: "old", image: "old", host: "h2", state: "exited", finishedAt: "2026-12-20T10:00:00Z" },
  { id: "d", name: "gone", image: "gone", host: "h2", state: "deleted" },
];
let server;
let asked;
const serve = async ({ login, stream = true, accepted = "username=me&password=p%26w" } = {}) => {
  asked = [];
  server = createServer((req, res) => {
    asked.push(req.url);
    if (req.url === "/api/token") {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        const good = body === accepted;
        res.writeHead(good ? 200 : 401, good ? { "Set-Cookie": "jwt=token1; Path=/; HttpOnly" } : {});
        res.end();
      });
      return;
    }
    if (login && req.headers.cookie !== "jwt=token1") {
      res.writeHead(401).end();
      return;
    }
    if (req.url === "/api/image/check") {
      res.end(
        JSON.stringify([
          { id: "a", result: { status: "update-available", currentVersion: "1", latestVersion: "2" } },
          { id: "b", result: { status: "up-to-date" } },
        ]),
      );
      return;
    }
    if (!stream) {
      res.end("<html></html>");
      return;
    }
    // The stream stays open: the reader has to leave by itself, and the list may come in pieces.
    const text = `retry: 3000\n\nevent: server-version\ndata: {"version":"v"}\n\nevent: containers-changed\ndata: ${JSON.stringify(containers)}\n\n`;
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.write(text.slice(0, 70));
    setTimeout(() => res.write(text.slice(70, 200)), 5);
    setTimeout(() => res.write(text.slice(200)), 10);
  });
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  return `http://127.0.0.1:${server.address().port}`;
};

beforeEach(() => forget());
afterEach(() => server?.closeAllConnections() ?? server?.close());

describe("Dozzle", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("counts containers and lists those that need a look", async () => {
    const data = await readDozzle({ url: `${await serve({ login: true })}/`, username: "me", password: "p&w" });
    expect(data.numbers).toEqual({ running: 2, stopped: 1, unhealthy: 1, updates: 1, total: 3 });
    expect(data.troubled.map(({ name, reason }) => [name, reason])).toEqual([
      ["db", "unhealthy"],
      ["old", "stopped"],
    ]);
    expect(data.updates).toMatchObject([{ name: "web", from: "1", to: "2" }]);
    expect(data.busy.map(({ name, cpu }) => [name, cpu])).toEqual([
      ["web", 40],
      ["db", 5],
    ]);
    expect(data.several).toBe(true);
  });

  it("signs in once and keeps the session", async () => {
    const url = await serve({ login: true });
    const config = { url, username: "me", password: "p&w" };
    expect((await readDozzle(config)).numbers.running).toBe(2);
    await readDozzle(config);
    expect(asked.filter((path) => path === "/api/token")).toHaveLength(1);
    forget();
    expect(await reasonOf(readDozzle({ url }))).toBe("key");
    expect(await reasonOf(readDozzle({ url, username: "me", password: "bad" }))).toBe("key");
  });

  it("requires both credentials even if the server responds without authentication", async () => {
    const url = await serve();
    expect(await reasonOf(readDozzle({ url }))).toBe("key");
    expect(await reasonOf(readDozzle({ url, username: "me" }))).toBe("key");
    expect(await reasonOf(readDozzle({ url, password: "p&w" }))).toBe("key");
    expect(asked).toHaveLength(0);
  });

  it("rejects missing credentials even after caching a successful authenticated result", async () => {
    const url = await serve({ login: true, accepted: "username=me&password=undefined" });
    expect((await readDozzle({ url, username: "me", password: "undefined" })).numbers.running).toBe(2);
    const requests = asked.length;
    expect(await reasonOf(readDozzle({ url, username: "me" }))).toBe("key");
    expect(await reasonOf(readDozzle({ url, username: "me", password: "" }))).toBe("key");
    expect(asked).toHaveLength(requests);
  });

  it("does not share cached results between different credentials containing a separator", async () => {
    const url = await serve({ login: true, accepted: "username=me%7Cpart&password=pass" });
    expect((await readDozzle({ url, username: "me|part", password: "pass" })).numbers.running).toBe(2);
    expect(await reasonOf(readDozzle({ url, username: "me", password: "part|pass" }))).toBe("key");
    expect(asked.filter((path) => path === "/api/token")).toHaveLength(2);
  });

  it("names the reason", async () => {
    const credentials = { username: "me", password: "p&w" };
    expect(await reasonOf(readDozzle({ url: "dozzle", ...credentials }))).toBe("address");
    expect(await reasonOf(readDozzle({ url: "http://127.0.0.1:1", ...credentials }))).toBe("down");
    expect(await reasonOf(readDozzle({ url: await serve({ stream: false }), ...credentials }))).toBe("missing");
  });
});
