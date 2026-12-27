import { closeSync, mkdtempSync, openSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { describe, expect, it, vi } from "vitest";

import { parseCaddy, readCaddy } from "./caddy-source";

const proxy = (dial) => ({ handler: "reverse_proxy", upstreams: [{ dial }] });
const route = (host, handle) => ({ match: [{ host: [host] }], handle: [handle] });
const config = (...routes) => ({ apps: { http: { servers: { main: { listen: [":443"], routes } } } } });

describe("Caddy discovery adapter", () => {
  it("finds literal DNS roots and groups aliases without conflating different upstreams", () => {
    const result = parseCaddy(
      config(
        route("photos-b.example.test", proxy("192.0.2.2:8080")),
        route("photos.example.test", { handler: "subroute", routes: [{ handle: [proxy("192.0.2.1:8080")] }] }),
        route("alias.example.test", proxy("192.0.2.1:8080")),
        route("*.example.test", proxy("192.0.2.9:8080")),
        route("redirect.example.test", { handler: "static_response", status_code: 308 }),
      ),
    );
    expect(result.applications).toHaveLength(2);
    expect(result.applications[0]).toMatchObject({
      aliases: ["alias.example.test", "photos.example.test"],
      url: "https://alias.example.test",
      upstream: { address: "192.0.2.1:8080", url: "http://192.0.2.1:8080" },
    });
    expect(result.present).toContain("redirect.example.test");
  });

  it("does not guess dynamic, balanced or non-IP upstreams", () => {
    const result = parseCaddy(
      config(
        route("one.example.test", proxy("container:8080")),
        route("two.example.test", {
          handler: "reverse_proxy",
          upstreams: [{ dial: "192.0.2.1:80" }, { dial: "192.0.2.2:80" }],
        }),
      ),
    );
    expect(result.applications.map(({ upstream }) => upstream)).toEqual([null, null]);
  });

  it("skips conditional paths and marks their hosts as present", () => {
    const conditional = route("conditional.example.test", proxy("192.0.2.2:80"));
    conditional.match[0].path = ["/admin/*"];
    const result = parseCaddy(config(route("one.example.test", proxy("192.0.2.1:80")), conditional));
    expect(result.applications).toHaveLength(1);
    expect(result.complete).toBe(false);
    expect(result.present).toContain("conditional.example.test");
  });

  it("rejects empty or malformed snapshots instead of treating them as deletion", () => {
    expect(() => parseCaddy(config())).toThrow("emptySource");
    expect(() => parseCaddy({ apps: {} })).toThrow("invalidSource");
    expect(() => parseCaddy(config({ match: [], handle: null }))).toThrow("invalidSource");
  });
});

it.runIf(process.platform === "linux")("rejects a stale single-file mount after its inode was unlinked", () => {
  const dir = mkdtempSync(join(tmpdir(), "spdpage-mount-"));
  const file = join(dir, "snapshot.json");
  writeFileSync(file, JSON.stringify(config(route("one.example.test", proxy("192.0.2.1:80")))));
  const fd = openSync(file, "r");
  try {
    vi.stubEnv("SPDPAGE_CADDY_CONFIG", `/proc/self/fd/${fd}`);
    expect(readCaddy().applications).toHaveLength(1);
    rmSync(file);
    expect(() => readCaddy()).toThrow("sourceMount");
  } finally {
    vi.unstubAllEnvs();
    closeSync(fd);
    rmSync(dir, { recursive: true, force: true });
  }
});
