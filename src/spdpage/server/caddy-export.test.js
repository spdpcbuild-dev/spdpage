// @vitest-environment node
import { execFile } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { collectRoutes, MAX_AGE, parseCaddy } from "./caddy-routes.mjs";
import { emptyDiscovery, normalizeDiscovery, reconcile } from "./discovery-model";

const cli = (...args) =>
  promisify(execFile)(process.execPath, ["scripts/caddy-export.mjs", ...args], { timeout: 8000 });
const route = (host, dial) => ({
  match: [{ host: [host] }],
  handle: [
    {
      handler: "subroute",
      routes: [
        {
          handle: [
            {
              handler: "reverse_proxy",
              upstreams: [{ dial }],
              headers: { request: { set: { Authorization: ["hidden-token"] } } },
              transport: { protocol: "http", tls: { server_name: "hidden-tls" } },
            },
          ],
        },
      ],
    },
  ],
});
const config = (...routes) => ({ apps: { http: { servers: { "hidden-server": { listen: [":443"], routes } } } } });
const sample = config(
  route("photos.example.test", "[2001:db8::1]:9443"),
  route("alias.example.test", "[2001:db8::1]:9443"),
  route("video.example.test", "hidden-container:8096"),
);
let dir;
let input;
let target;
let server;
const exported = () => JSON.parse(readFileSync(target, "utf8"));
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "spd-export-"));
  input = join(dir, "source.json");
  target = join(dir, "caddy.json");
  writeFileSync(input, JSON.stringify(sample));
});
afterEach(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  server = null;
  rmSync(dir, { recursive: true, force: true });
});

describe("Caddy export", () => {
  it("supports adapted JSON with no API, redacts the export and prints only counts on check", async () => {
    const check = await cli("--input", input, "--check");
    expect(JSON.parse(check.stdout)).toEqual({
      servers: 1,
      domains: 3,
      applications: 2,
      withIP: 1,
      namedReady: 0,
      complete: true,
    });
    expect(check.stderr).toBe("");
    expect(readdirSync(dir)).toEqual(["source.json"]);
    await cli("--input", input, "--dir", dir);
    expect(statSync(target).mode & 0o007).toBe(0);
    expect(readFileSync(target, "utf8")).not.toContain("hidden");
    const result = parseCaddy(exported());
    expect(result.applications).toEqual(parseCaddy(sample).applications);
    expect(result.applications[0].upstream.url).toBe("https://[2001:db8::1]:9443");
    expect(result.applications[1].upstream).toBeNull();
    await cli("--input", input, "--dir", dir);
    expect(parseCaddy(exported()).since).toBe(result.since);
  });

  it.each(["port", "socket"])(
    "reads just the HTTP servers over a local %s, refuses redirects and resets continuity",
    async (mode) => {
      const calls = [];
      let redirect = false;
      server = createServer((req, res) => {
        calls.push([req.method, req.url]);
        if (redirect) res.writeHead(302, { Location: "/hidden" });
        res.end(JSON.stringify(sample.apps.http.servers));
      });
      const path = join(dir, "admin.sock");
      await new Promise((resolve, reject) => {
        server.once("error", reject);
        if (mode === "socket") server.listen(path, resolve);
        else server.listen(0, "127.0.0.1", resolve);
      });
      const args = [
        ...(mode === "socket" ? ["--socket", path] : ["--api", `http://127.0.0.1:${server.address().port}`]),
        "--dir",
        dir,
      ];
      await cli(...args);
      const first = parseCaddy(exported());
      redirect = true;
      await expect(cli(...args)).rejects.toMatchObject({ code: 1, stdout: "" });
      expect(() => parseCaddy(exported())).toThrow("invalidSource");
      redirect = false;
      await cli(...args);
      expect(parseCaddy(exported()).since).toBeGreaterThan(first.since);
      expect(calls).toEqual(Array(3).fill(["GET", "/config/apps/http/servers/"]));
    },
  );

  it("checks a trusted named backend only on request, without guessing its IP or exposing the name", async () => {
    server = createServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const data = config(route("photos.example.test", `localhost:${server.address().port}`));
    writeFileSync(input, JSON.stringify(data));
    await cli("--input", input, "--dir", dir);
    expect(parseCaddy(exported()).applications[0].reachable).toBeUndefined();
    await cli("--input", input, "--dir", dir, "--probe-names");
    expect(readFileSync(target, "utf8")).not.toContain("localhost");
    const snapshot = parseCaddy(exported());
    expect(snapshot.applications[0]).toMatchObject({ reachable: true, upstream: null });
    const result = reconcile(
      { ...emptyDiscovery(), initialized: true },
      snapshot,
      [],
      normalizeDiscovery({ enabled: true }),
      { host: {}, upstream: {} },
      Date.now(),
    );
    expect(result.actions).toMatchObject([
      { type: "add", app: { url: "https://photos.example.test", upstream: null } },
    ]);
  });

  it("keeps unavailable, ambiguous and conditional targets out of automatic decisions", () => {
    const conditional = route("conditional.example.test", "internal:8080");
    conditional.match[0].path = ["/hidden-path"];
    const targets = new Map();
    const data = collectRoutes(
      config(conditional, route("a.example.test", "a:80"), route("a.example.test", "b:80")),
      targets,
    );
    expect(targets.size).toBe(0);
    expect(data.complete).toBe(false);
    expect(data.routes).toHaveLength(1);
    expect(JSON.stringify(data)).not.toContain("hidden-path");
  });

  it("rejects expired, future or malformed exports", () => {
    const now = Date.now();
    const data = { ...collectRoutes(sample), spdpageExport: { version: 1, at: now, since: now } };
    expect(() => parseCaddy(data, "test", now + MAX_AGE + 1)).toThrow("staleSource");
    expect(() => parseCaddy(data, "test", now - 1)).toThrow("invalidSource");
    data.routes[0].dial = "internal:443";
    expect(() => parseCaddy(data)).toThrow("invalidSource");
  });

  it("refuses arbitrary URLs, unrelated files and overlapping input and output", async () => {
    await expect(cli("--api", "http://example.test:2019", "--check")).rejects.toMatchObject({ code: 2 });
    await expect(cli("--api", "http://127.0.0.1:2019/load", "--check")).rejects.toMatchObject({ code: 2 });
    writeFileSync(target, "{}");
    await expect(cli("--input", target, "--dir", dir)).rejects.toMatchObject({ code: 2 });
    await expect(cli("--input", input, "--dir", dir)).rejects.toMatchObject({ code: 1 });
    expect(readFileSync(target, "utf8")).toBe("{}");
  });
});
