import { Buffer } from "node:buffer";
import net from "node:net";

const maxResponse = 64 * 1024;
// Apcupsd NIS uses a two-byte big-endian size followed by ASCII status records.
// The terminal size is zero; TCP packets can split any header or record.
export function parseStatus(buffer) {
  const values = {};
  let offset = 0;
  while (buffer.length - offset >= 2) {
    const length = buffer.readUInt16BE(offset);
    offset += 2;
    if (length === 0) return values;
    if (buffer.length - offset < length) return null;
    const line = buffer.toString("ascii", offset, offset + length).trim();
    offset += length;
    const split = line.indexOf(":");
    if (split > 0 && !line.startsWith("END APC")) values[line.slice(0, split).trim()] = line.slice(split + 1).trim();
  }
  return null;
}
export function readApcStatus(url) {
  return new Promise((resolve, reject) => {
    let address;
    try {
      address = new URL(url);
      // Legacy compact configs also accepted an HTTP-formatted address for the same NIS socket.
      if (!["tcp:", "http:"].includes(address.protocol) || address.username || address.password || !address.hostname)
        throw new Error("Invalid UPS address");
    } catch {
      reject(new Error("Invalid UPS address"));
      return;
    }
    const socket = new net.Socket();
    const chunks = [];
    let size = 0;
    let settled = false;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      if (error) reject(error);
      else resolve(value);
    };
    const timer = setTimeout(() => finish(new Error("UPS timeout")), 5000);
    socket.on("connect", () => {
      // Fixed read-only request; nothing from client configuration can change the command.
      const cmd = Buffer.from("status", "ascii");
      const packet = Buffer.alloc(cmd.length + 2);
      packet.writeUInt16BE(cmd.length);
      cmd.copy(packet, 2);
      socket.write(packet);
    });
    socket.on("data", (chunk) => {
      chunks.push(chunk);
      size += chunk.length;
      if (size > maxResponse) {
        finish(new Error("UPS response too large"));
        return;
      }
      const result = parseStatus(Buffer.concat(chunks));
      if (result !== null) finish(null, result);
    });
    socket.on("error", () => finish(new Error("UPS unavailable")));
    socket.on("close", () => finish(new Error("Incomplete UPS response")));
    socket.connect({ host: address.hostname.replace(/^\[|\]$/g, ""), port: Number(address.port || 3551) });
  });
}
