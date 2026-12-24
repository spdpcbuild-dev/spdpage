import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { createServer } from "http";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let folder;
let hosts;
let server;
let base;
let answers;

const read = async (options) => {
  const lines = Object.entries(options).map(([key, value]) => `    ${key}: ${value}\n`);
  writeFileSync(join(folder, "hosts.yaml"), `- Second:\n${lines.join("")}`);
  hosts.forgetHosts();
  return (await hosts.readHosts())[0];
};
const beszel = () => ({ type: "beszel", url: base, username: "me", password: "secret", system: "second" });

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-"));
  vi.resetModules();
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  vi.doMock("utils/logger", () => ({ default: () => ({ error: vi.fn(), info: vi.fn(), debug: vi.fn() }) }));
  hosts = await import("./hosts");
  answers = {
    "/api/collections/users/auth-with-password": [200, { token: "t" }],
    "/api/collections/systems/records": [200, { items: [{ id: "a", name: "Second", status: "up", info: { cpu: 3 } }] }],
    "/api/collections/system_stats/records": [200, { items: [{ stats: { cpu: 5, d: 100, du: 40, m: 8, mu: 2 } }] }],
  };
  server = createServer((req, res) => {
    const [status, body] = answers[req.url.split("?")[0]] ?? [404, "<html></html>"];
    res.statusCode = status;
    res.end(typeof body === "string" ? body : JSON.stringify(body));
  });
  await new Promise((done) => {
    server.listen(0, "127.0.0.1", done);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  await new Promise((done) => {
    server.close(done);
    server.closeAllConnections();
  });
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true, force: true });
});

describe("reasons why a host does not answer", () => {
  it("reads a Beszel system with an ordinary account", async () => {
    expect(await read(beszel())).toMatchObject({ online: true, cpu: 5, disks: [{ path: "/" }] });
  });

  it("tells a wrong login, a wrong name and a stopped agent apart", async () => {
    expect(await read({ ...beszel(), system: "other" })).toMatchObject({ online: false, reason: "system" });
    answers["/api/collections/systems/records"] = [200, { items: [{ id: "a", name: "second", status: "down" }] }];
    expect(await read(beszel())).toMatchObject({ online: false, reason: "down" });
    answers["/api/collections/users/auth-with-password"] = [400, { message: "Failed to authenticate." }];
    expect(await read({ ...beszel(), username: "other" })).toMatchObject({ online: false, reason: "login" });
  });

  it("tells a wrong address from another program and a closed port", async () => {
    expect(await read({ ...beszel(), url: "192.0.2.1:8090" })).toMatchObject({ reason: "url" });
    answers = { "/api/collections/_superusers/auth-with-password": [200, "<html></html>"] };
    expect(await read(beszel())).toMatchObject({ reason: "notBeszel" });
    expect(await read({ type: "glances", url: base })).toMatchObject({ reason: "notGlances" });
    expect(await read({ ...beszel(), url: "http://127.0.0.1:1" })).toMatchObject({ reason: "unreachable" });
  });

  it("finds disks by the end of their path and names the ones it knows", async () => {
    const efs = { USB_1: { d: 1000, du: 300 }, sdc1: { d: 500, du: 5 } };
    answers["/api/collections/system_stats/records"] = [200, { items: [{ stats: { cpu: 5, d: 100, du: 40, efs } }] }];
    const host = await read({ ...beszel(), disks: '["/", "/mnt/usb1", "/mnt/usb2"]' });
    expect(host.disks.map((disk) => [disk.name, Boolean(disk.total), Boolean(disk.missing)])).toEqual([
      ["/", true, false],
      ["usb1", true, false],
      ["usb2", false, true],
    ]);
    expect(host.knownDisks).toEqual(["/", "USB_1", "sdc1"]);
  });

  it("does not send the address or the password to the page", async () => {
    const answer = JSON.stringify(await read({ ...beszel(), url: "http://127.0.0.1:1" }));
    expect(answer).not.toContain("127.0.0.1");
    expect(answer).not.toContain("secret");
  });
});

describe("health of the drives", () => {
  const drive = (values) => ({ name: "/dev/sda", model: "Disk A", state: "PASSED", temp: 34, hours: 100, ...values });

  it("comes from Beszel and tells signs of a failure", async () => {
    answers["/api/collections/smart_devices/records"] = [
      200,
      {
        items: [
          drive({ name: "/dev/sdb", attributes: [{ id: 5, n: "Reallocated_Sector_Ct", rv: 8 }] }),
          drive({ attributes: [{ id: 5, n: "Reallocated_Sector_Ct", rv: 0 }] }),
          drive({
            name: "/dev/nvme0",
            attributes: [
              { n: "MediaErrors", rv: 0 },
              { n: "AvailableSpare", rv: 4 },
              { n: "AvailableSpareThreshold", rv: 10 },
              { n: "PercentageUsed", rv: 97 },
            ],
          }),
          drive({ name: "/dev/sdc", state: "FAILED", attributes: null }),
        ],
      },
    ];
    const { smart } = await read(beszel());
    expect(smart.drives.map(({ name, level, signs }) => [name, level, signs.map(({ kind }) => kind)])).toEqual([
      ["nvme0", "warn", ["spare", "worn"]],
      ["sda", "ok", []],
      ["sdb", "warn", ["reallocated"]],
      ["sdc", "fail", []],
    ]);
  });

  it("can be hidden, and an older Beszel without it does no harm", async () => {
    expect(await read(beszel())).toMatchObject({ online: true, smart: { drives: [], problem: "none" } });
    expect((await read({ ...beszel(), smart: "hide" })).smart).toBeUndefined();
  });

  it("comes from Scrutiny for this machine", async () => {
    const device = { device_name: "sda", model_name: "Disk A", capacity: 4e12 };
    answers["/api/summary"] = [
      200,
      {
        data: {
          summary: {
            a: { device: { ...device, host_id: "nas", device_status: 0 }, smart: { temp: 30, power_on_hours: 5 } },
            b: { device: { ...device, device_name: "sdb", host_id: "nas", device_status: 2 }, smart: { temp: 31 } },
            c: { device: { ...device, host_id: "other", device_status: 1 }, smart: {} },
          },
        },
      },
    ];
    const host = await read({ type: "local", smart: "scrutiny", smartUrl: base, smartSystem: "NAS" });
    expect(host.smart.drives.map(({ name, level }) => [name, level])).toEqual([
      ["sda", "ok"],
      ["sdb", "warn"],
    ]);
    expect((await read({ type: "local", smart: "beszel" })).smart.problem).toBe("noHub");
    expect((await read({ type: "local" })).smart).toBeUndefined();
  });
});
