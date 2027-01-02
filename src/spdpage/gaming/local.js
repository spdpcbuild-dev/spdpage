// Asks an application at home. Unlike the pages of game networks it may have a certificate of its own, as elsewhere
// in Homepage, and the answer can be cut off once enough of it is there.
import { request as httpRequest } from "http";
import { request as httpsRequest } from "https";

import { ReaderError, SECOND } from "./reader";

export const baseOf = (value) => {
  const url = String(value ?? "")
    .trim()
    .replace(/\/+$/, "");
  if (!/^https?:\/\/[^/]/.test(url)) throw new ReaderError("address");
  return url;
};

export function askLocal(
  address,
  { method = "GET", headers = {}, body, limit = 20 * 1024 * 1024, enough, strictTLS = false } = {},
) {
  return new Promise((resolve, reject) => {
    const secure = address.startsWith("https:");
    const data = body === undefined ? null : Buffer.from(body);
    const down = () => reject(new ReaderError("down")); // the original error could hold the address with a key
    let sent;
    try {
      sent = (secure ? httpsRequest : httpRequest)(
        address,
        {
          method,
          headers: { ...headers, ...(data && { "Content-Length": data.length }) },
          ...(secure && { rejectUnauthorized: strictTLS }),
        },
        (response) => {
          const chunks = [];
          let size = 0;
          const done = () => {
            clearTimeout(timer);
            resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) });
          };
          response.on("data", (chunk) => {
            chunks.push(chunk);
            size += chunk.length;
            if (size > limit || enough?.(chunk, chunks)) {
              done();
              sent.destroy();
            }
          });
          response.on("end", done);
          response.on("error", down);
        },
      );
    } catch {
      down();
      return;
    }
    const timer = setTimeout(() => {
      sent.destroy();
      down();
    }, 12 * SECOND);
    sent.on("error", () => {
      clearTimeout(timer);
      down();
    });
    sent.end(data ?? undefined);
  });
}

// The usual meaning of an answer; what is not here is a good one.
export function checked(answer) {
  if ([401, 403].includes(answer.status)) throw new ReaderError("key");
  if (answer.status === 404) throw new ReaderError("missing");
  if (answer.status >= 500) throw new ReaderError("down");
  if (answer.status < 200 || answer.status > 299) throw new ReaderError("denied");
  return answer;
}

export function jsonOf(answer) {
  try {
    return JSON.parse(checked(answer).body.toString("utf8"));
  } catch (error) {
    throw error instanceof ReaderError ? error : new ReaderError("denied");
  }
}
