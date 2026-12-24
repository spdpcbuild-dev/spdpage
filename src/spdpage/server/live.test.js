import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { createServer } from "http";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let folder;
let live;
let server;
let base;
let streams;
let asked;
let member;

beforeEach(async () => {
  streams = [];
  asked = [];
  member = true;
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const json = (data) => res.end(JSON.stringify(data));
      if (req.url === "/api/realtime" && req.method === "GET") {
        res.writeHead(200, { "Content-Type": "text/event-stream" });
        res.write('id:c1\nevent:PB_CONNECT\ndata:{"clientId":"c1"}\n\n');
        streams.push(res);
      } else if (req.url === "/api/realtime") {
        const { subscriptions } = JSON.parse(body);
        if (req.headers.authorization !== "member") {
          res.writeHead(404).end("{}"); // as Beszel answers a superuser
          return;
        }
        asked.push([req.headers.authorization, decodeURIComponent(subscriptions[0])]);
        res.writeHead(204).end();
        const message = `event:${subscriptions[0]}\ndata:${JSON.stringify({ stats: { cpu: 40, mem: [200, 50], la: [1.5, 1, 1] }, info: { dt: 61 } })}\n\n`;
        // Cut in the middle, as a network may do.
        streams[0].write(message.slice(0, 60));
        setTimeout(() => streams[0].write(message.slice(60)), 20);
      } else if (req.url.includes("/collections/users/auth-with-password")) {
        if (!member) res.writeHead(400);
        json({ token: "member" });
      } else if (req.url.includes("auth-with-password")) json({ token: "superuser" });
      else json({ items: [{ id: "s1", name: "nas", status: "up", info: {} }] });
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  folder = mkdtempSync(join(tmpdir(), "spdpage-live-"));
  writeFileSync(
    join(folder, "hosts.yaml"),
    `- NAS:\n    type: beszel\n    url: ${base}\n    username: a\n    password: b\n    system: nas\n`,
  );
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  vi.resetModules();
  delete globalThis.__spdpage;
  live = await import("./live");
});
afterEach(async () => {
  live.forgetLive();
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true, force: true });
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

describe("live readings", () => {
  it("listens to Beszel and hands out averages of the chosen step", async () => {
    expect(await live.livePoints("NAS", 1)).toMatchObject({ step: 1000, problem: null, points: [] });
    await vi.waitFor(async () => expect((await live.livePoints("NAS", 1)).points).toHaveLength(1), 4000);
    expect((await live.livePoints("NAS", 1)).points[0].slice(1)).toEqual([40, 25, 61, 1.5]);
    const [host] = await live.withLive([{ name: "NAS", online: true, cpu: 1, memoryTotal: 200, memoryUsed: 1 }], 1);
    expect(host).toMatchObject({ cpu: 40, memoryUsed: 50, temperature: 61, load: 1.5 });
    expect(host.live).toBeUndefined();
    const [charted] = await live.withLive([{ name: "NAS", online: true, memoryTotal: 200 }], 1, ["NAS"]);
    expect(charted.live).toMatchObject({ step: 1000, problem: null });
    expect(charted.live.points.at(-1)[1]).toBe(charted.cpu);
    expect(asked).toEqual([["member", 'rt_metrics?options={"query":{"system":"s1"}}']]);
    expect(streams).toHaveLength(1);
    expect(await live.livePoints("Nobody", 1)).toBeNull();
  });

  it("says when the Beszel account may not have live readings", async () => {
    member = false;
    await live.livePoints("NAS", 1);
    await vi.waitFor(async () => expect((await live.livePoints("NAS", 1)).problem).toBe("access"), 4000);
  });

  it("averages whole steps only", () => {
    const points = [
      [10_000, 10, null, 50],
      [11_000, 20, null, null],
      [12_000, 90, 5, 60],
    ];
    expect(live.average(points, 2000, 13_500)).toEqual([[10_000, 15, null, 50]]);
  });
});
