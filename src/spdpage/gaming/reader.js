// What the tiles of game networks share on the server: a short memory of answers and small helpers.
import { createHash } from "crypto";

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
export const MAX_PEOPLE = 12;

export class ReaderError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason; // key, limit, down, denied or missing
  }
}

// Asks one network. After "too many questions" it stays quiet for five minutes.
export function createNetwork() {
  const memory = new Map(); // many browsers cost as much as one
  let quietUntil = 0;
  return {
    forget() {
      memory.clear();
      quietUntil = 0;
    },
    drop: (id) => memory.delete(id),
    async ask(url, options = {}) {
      if (Date.now() < quietUntil) throw new ReaderError("limit");
      let response;
      try {
        response = await fetch(url, { ...options, signal: AbortSignal.timeout(12 * SECOND) });
      } catch {
        throw new ReaderError("down"); // the original error could hold the address with a key
      }
      if (response.status === 429) {
        quietUntil = Date.now() + 5 * MINUTE;
        throw new ReaderError("limit");
      }
      if (response.status >= 500) throw new ReaderError("down");
      return response;
    },
    // When the network is away or asks for a pause, the last answer is good for another hour.
    async remember(id, life, work) {
      const now = Date.now();
      const known = memory.get(id);
      if (known?.pending) return known.pending;
      if (known && now - known.at < life) return known.value;
      const pending = work().then(
        (value) => {
          memory.set(id, { value, at: Date.now() });
          return value;
        },
        (error) => {
          if (known && ["down", "limit"].includes(error.reason) && now - known.at < HOUR) {
            memory.set(id, known);
            return known.value;
          }
          memory.delete(id);
          throw error;
        },
      );
      memory.set(id, { ...known, pending });
      return pending;
    },
  };
}

export const mark = (key) => createHash("sha256").update(key).digest("hex").slice(0, 16);

export const secure = (url) => (typeof url === "string" && url ? url.replace(/^http:/, "https:") : null);

export const listOf = (value) =>
  (Array.isArray(value) ? value : String(value ?? "").split(","))
    .map((item) => String(item).trim())
    .filter(Boolean)
    .slice(0, MAX_PEOPLE);

export const isAll = (names) => names.length === 1 && ["all", "true"].includes(names[0].toLowerCase());

export const gamesWanted = (games) =>
  games === undefined || games === "" ? 3 : Math.min(10, Math.max(0, Math.trunc(Number(games)) || 0));

// A part that the owner of an account keeps private is left out; it does not take the tile down.
export const orNothing = (promise) =>
  promise.catch((error) => {
    if (["denied", "missing"].includes(error.reason)) return null;
    throw error;
  });

// Those who play stand first, then those online.
export function inOrder(people) {
  const rank = (person) => (person.game ? 0 : person.online ? 1 : 2);
  return people.filter(({ name }) => name).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

// The tile gets a reason, never the original error, and explains it in the language of the page.
export function createHandler(read, getServiceWidget, logger) {
  return async function handler(req, res) {
    const { group, service, index } = req.query;
    const widget = await getServiceWidget(group, service, index);
    if (!widget) return res.status(400).json({ error: "Invalid proxy service type" });
    try {
      return res.status(200).json(await read(widget));
    } catch (error) {
      if (!(error instanceof ReaderError)) throw error;
      logger.warn("Service '%s': %s", service, error.reason);
      return res.status(200).json({ problem: error.reason });
    }
  };
}
