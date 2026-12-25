import { createServer } from "net";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) }));
vi.mock("utils/config/service-helpers", () => ({ default: vi.fn() }));

import { answerOf, devicesOf, forget, frame, placeOf, question, readRustdesk, unframe } from "./client";
import widget from "./widget";

import { expectWidgetConfigShape } from "test-utils/widget-config";

const reasonOf = (promise) =>
  promise.then(
    () => null,
    (error) => error.reason,
  );
let server;
const serve = (answer) =>
  new Promise((resolve) => {
    server = createServer((socket) => socket.on("data", (data) => answer(socket, data)));
    server.listen(0, "127.0.0.1", () => resolve(`127.0.0.1:${server.address().port}`));
  });

beforeEach(() => forget());
afterEach(() => server?.close());

describe("RustDesk", () => {
  it("has a valid definition", () => expectWidgetConfigShape(widget));

  it("understands addresses", () => {
    expect(placeOf("rust.lan")).toEqual({ host: "rust.lan", port: 21115 });
    expect(placeOf("https://rust.lan/x")).toEqual({ host: "rust.lan", port: 21115 });
    expect(placeOf("10.0.0.5:21116")).toEqual({ host: "10.0.0.5", port: 21115 });
    expect(placeOf("10.0.0.5:3000")).toEqual({ host: "10.0.0.5", port: 3000 });
    expect(placeOf("")).toBeNull();
    expect(placeOf("a b")).toBeNull();
  });

  it("understands the list of devices", () => {
    expect(devicesOf("PC = 123 456 789, 987654321,, Mum's laptop: mum-pc")).toEqual([
      { id: "123456789", name: "PC" },
      { id: "987654321", name: "987654321" },
      { id: "mum-pc", name: "Mum's laptop" },
    ]);
  });

  it("speaks the protocol", () => {
    // What a real server accepts for the device "1": field 23 with the name of who asks and the device.
    expect(question(["1"]).toString("hex")).toBe("3cba010c0a0773706470616765120131");
    for (const size of [0, 63, 64, 300]) {
      const data = Buffer.alloc(size, 7);
      expect(unframe(frame(data))).toEqual(data);
      expect(unframe(frame(data).subarray(0, -1))).toBeNull();
    }
    // Nine devices: the first, the second and the ninth are online.
    const answer = Buffer.from("c201040a02c080", "hex");
    expect(answerOf(answer, 9)).toEqual([true, true, false, false, false, false, false, false, true]);
    expect(() => answerOf(Buffer.from("820100", "hex"), 1)).toThrow("denied");
  });

  it("shows who is online", async () => {
    const url = await serve((socket) => {
      const answer = frame(Buffer.from("c201030a0140", "hex"));
      socket.write(answer.subarray(0, 3)); // an answer may come in pieces
      setTimeout(() => socket.write(answer.subarray(3)), 5);
    });
    const data = await readRustdesk({ url, devices: "A=1, B=2" });
    expect(data.numbers).toEqual({ online: 1, offline: 1, devices: 2, relay: false });
    expect(data.list.map(({ name, online }) => [name, online])).toEqual([
      ["B", true],
      ["A", false],
    ]);
    expect(data.list[0].seen).toBeTruthy();
  });

  it("names the reason", async () => {
    expect(await reasonOf(readRustdesk({ devices: "1" }))).toBe("address");
    expect(await reasonOf(readRustdesk({ url: "rust.lan" }))).toBe("missing");
    expect(await reasonOf(readRustdesk({ url: "127.0.0.1:1", devices: "1" }))).toBe("down");
    const url = await serve((socket) => socket.end());
    expect(await reasonOf(readRustdesk({ url, devices: "1" }))).toBe("denied");
  });
});
