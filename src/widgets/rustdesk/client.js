// Asks a self-hosted RustDesk server which devices are online, the same way as RustDesk itself does for its list of
// recent connections. It works with the free server, needs no account and no key, and cannot connect to a device.
import { connect } from "net";

import { createNetwork, mark, ReaderError, SECOND } from "spdpage/gaming/reader";

const PORT = 21115; // of the ID server, for its test of the network and for these questions
const RELAY = 21117;
const MAX_DEVICES = 50;
const WAIT = 6 * SECOND;

const network = createNetwork();
const seen = new Map(); // when a device was last online, as far as this server noticed
export const forget = () => {
  network.forget();
  seen.clear();
};

// "rustdesk.example.com", with a port of its own, or a whole address.
export function placeOf(value) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  try {
    const { hostname, port } = new URL(/^[a-z]+:\/\//i.test(text) ? text : `tcp://${text}`);
    // The port of the ID server that people know is 21116; questions go to the one before it.
    return hostname
      ? { host: hostname.replace(/^\[|\]$/g, ""), port: port && port !== "21116" ? Number(port) : PORT }
      : null;
  } catch {
    return null;
  }
}

// "PC=123 456 789, 987654321": a name is optional.
export const devicesOf = (value) =>
  (Array.isArray(value) ? value : String(value ?? "").split(/[,\n]/))
    .map((item) => {
      const [, name, id] = /^(?:(.*?)\s*[=:]\s*)?([\w\s.@-]+)$/.exec(String(item).trim()) ?? [];
      const clean = id?.replace(/\s+/g, "");
      return clean ? { id: clean, name: name?.trim() || clean } : null;
    })
    .filter(Boolean)
    .slice(0, MAX_DEVICES);

// --- The few pieces of the protocol that are needed (protobuf in frames with a length of one to four bytes).
function varint(number) {
  const bytes = [];
  let rest = number;
  while (rest > 127) {
    bytes.push((rest & 127) | 128);
    rest >>>= 7;
  }
  return Buffer.from([...bytes, rest]);
}
const field = (number, data) => Buffer.concat([varint((number << 3) | 2), varint(data.length), data]);

export function frame(data) {
  const size = data.length;
  if (size <= 0x3f) return Buffer.concat([Buffer.from([size << 2]), data]);
  const head = Buffer.alloc(2);
  if (size > 0x3fff) throw new ReaderError("denied");
  head.writeUInt16LE((size << 2) | 1);
  return Buffer.concat([head, data]);
}

export function unframe(data) {
  if (data.length === 0) return null;
  const head = (data[0] & 3) + 1;
  if (data.length < head) return null;
  const size = data.readUIntLE(0, head) >>> 2;
  return data.length < head + size ? null : data.subarray(head, head + size);
}

export const question = (ids) =>
  frame(field(23, Buffer.concat([field(1, Buffer.from("spdpage")), ...ids.map((id) => field(2, Buffer.from(id)))])));

function readFields(data) {
  const fields = {};
  let at = 0;
  const number = () => {
    let value = 0;
    for (let shift = 0; shift < 35; shift += 7) {
      const byte = data[at++];
      if (byte === undefined) throw new ReaderError("denied");
      value |= (byte & 127) << shift;
      if (byte < 128) return value;
    }
    throw new ReaderError("denied");
  };
  while (at < data.length) {
    const tag = number();
    if ((tag & 7) === 2) {
      const size = number();
      fields[tag >>> 3] = data.subarray(at, at + size);
      at += size;
    } else if ((tag & 7) === 0) number();
    else throw new ReaderError("denied");
  }
  return fields;
}

// One bit for each device, from left to right.
export function answerOf(data, count) {
  const answer = readFields(data)[24];
  if (!answer) throw new ReaderError("denied");
  const states = readFields(answer)[1] ?? Buffer.alloc(0);
  return Array.from({ length: count }, (_, index) => Boolean((states[index >> 3] ?? 0) & (128 >> (index & 7))));
}

function talk({ host, port }, message) {
  return new Promise((resolve, reject) => {
    const socket = connect({ host, port });
    let data = Buffer.alloc(0);
    const end = (work, value) => {
      socket.destroy();
      work(value);
    };
    socket.setTimeout(WAIT, () => end(reject, new ReaderError("down")));
    socket.on("connect", () => (message ? socket.write(message) : end(resolve, true)));
    socket.on("data", (chunk) => {
      data = Buffer.concat([data, chunk]);
      const whole = unframe(data);
      if (whole) end(resolve, whole);
      else if (data.length > 65536) end(reject, new ReaderError("denied"));
    });
    socket.on("error", () => end(reject, new ReaderError("down")));
    // Closed without a word: something else stands there, or it takes us for its own console.
    socket.on("close", () => reject(new ReaderError("denied")));
  });
}

export async function readRustdesk({ url, devices }) {
  const place = placeOf(url);
  if (!place) throw new ReaderError("address");
  const wanted = devicesOf(devices);
  if (wanted.length === 0) throw new ReaderError("missing");
  const ids = wanted.map(({ id }) => id);
  const key = mark(`${place.host}:${place.port}|${ids}`);
  const [states, relay] = await Promise.all([
    network.remember(`${key}:states`, 15 * SECOND, async () => answerOf(await talk(place, question(ids)), ids.length)),
    network
      .remember(`${key}:relay`, 60 * SECOND, () => talk({ host: place.host, port: RELAY }))
      .then(Boolean)
      .catch(() => false),
  ]);
  const now = new Date().toISOString();
  const list = wanted.map(({ id, name }, index) => {
    if (states[index]) seen.set(`${key}:${id}`, now);
    return { id, name, online: states[index], seen: seen.get(`${key}:${id}`) ?? null };
  });
  const online = states.filter(Boolean).length;
  return {
    numbers: { online, offline: list.length - online, devices: list.length, relay },
    list: list.sort((a, b) => Number(b.online) - Number(a.online)),
  };
}
