// A small reader of the PlayStation Network. Sony has no public API for this: the addresses are the ones its own
// phone app uses, as documented by https://github.com/andshrew/PlayStation-Trophies. Nothing is ever changed there.
import { createHash } from "crypto";
import { join } from "path";

import { DATA_DIR, readJson, writeAtomic } from "spdpage/server/store";

const OAUTH = "https://ca.account.sony.com/api/authz/v3/oauth";
const USERS = "https://m.np.playstation.com/api/userProfile/v1/internal/users";
const PRESENCES = "https://m.np.playstation.com/api/userProfile/v2/internal/users";
const TROPHIES = "https://m.np.playstation.com/api/trophy/v1/users";
const GAMES = "https://m.np.playstation.com/api/gamelist/v2/users";
const DEVICES = "https://dms.api.playstation.com/api/v1/devices/accounts/me";
const NAMES = "https://us-prof.np.community.playstation.net/userProfile/v1/users";

// Public identifiers of the PlayStation app, the same for everybody
const REDIRECT = "com.scee.psxandroid.scecompcall://redirect";
const SCOPE = "psn:mobile.v2.core psn:clientapp";
const CLIENT = "09515159-7237-4370-9b40-3806e67c0891";
const CLIENT_LOGIN = "Basic MDk1MTUxNTktNzIzNy00MzcwLTliNDAtMzgwNmU2N2MwODkxOnVjUGprYTV0bnRCMktxc1A=";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const KEY_LIFE = 60 * DAY;
const MAX_PEOPLE = 12;
const FILE = join(DATA_DIR, "psn.json");

export class PsnError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason; // key, limit, down, denied or missing
  }
}

const sessions = new Map(); // key -> { access, accessUntil, refresh, refreshUntil, loggingIn }
const memory = new Map(); // short memory of answers, so many browsers cost as much as one
let quietUntil = 0;

export function forget() {
  sessions.clear();
  memory.clear();
  quietUntil = 0;
}

const mark = (key) => createHash("sha256").update(key).digest("hex").slice(0, 16);

// PlayStation does not say how old a key is, so the day it was first used is written down (never the key itself).
function firstUse(key) {
  const known = readJson(FILE) ?? {};
  const id = mark(key);
  if (!Number.isFinite(known[id])) {
    const recent = Object.entries(known).filter(([, since]) => Date.now() - since < 2 * KEY_LIFE);
    known[id] = Date.now();
    try {
      writeAtomic(FILE, JSON.stringify({ ...Object.fromEntries(recent), [id]: known[id] }));
    } catch {
      // a read-only folder only costs the reminder
    }
  }
  return known[id];
}

async function ask(url, options = {}) {
  if (Date.now() < quietUntil) throw new PsnError("limit");
  let response;
  try {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(12 * SECOND) });
  } catch {
    throw new PsnError("down");
  }
  if (response.status === 429) {
    quietUntil = Date.now() + 5 * MINUTE;
    throw new PsnError("limit");
  }
  if (response.status >= 500) throw new PsnError("down");
  return response;
}

async function token(fields) {
  const response = await ask(`${OAUTH}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: CLIENT_LOGIN },
    body: new URLSearchParams({ ...fields, token_format: "jwt" }).toString(),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.access_token) throw new PsnError("key");
  const now = Date.now();
  return {
    access: data.access_token,
    accessUntil: now + ((data.expires_in ?? 3600) - 60) * SECOND,
    refresh: data.refresh_token,
    refreshUntil: now + (data.refresh_token_expires_in ?? 0) * SECOND,
  };
}

async function logIn(key) {
  const query = new URLSearchParams({
    access_type: "offline",
    client_id: CLIENT,
    redirect_uri: REDIRECT,
    response_type: "code",
    scope: SCOPE,
  });
  const response = await ask(`${OAUTH}/authorize?${query}`, {
    headers: { Cookie: `npsso=${key}` },
    redirect: "manual",
  });
  const code = new URLSearchParams((response.headers.get("location") ?? "").split("?")[1]).get("code");
  if (!code) throw new PsnError("key");
  return token({ code, redirect_uri: REDIRECT, grant_type: "authorization_code" });
}

async function open(key) {
  const session = sessions.get(key) ?? {};
  sessions.set(key, session);
  if (session.access && Date.now() < session.accessUntil) return session;
  session.loggingIn ??= (async () => {
    try {
      let next = null;
      if (session.refresh && Date.now() < session.refreshUntil) {
        next = await token({ refresh_token: session.refresh, grant_type: "refresh_token", scope: SCOPE }).catch(
          (error) => {
            if (error.reason !== "key") throw error;
            return null; // the key itself may still be good
          },
        );
      }
      Object.assign(session, next ?? (await logIn(key)));
    } finally {
      session.loggingIn = null;
    }
  })();
  await session.loggingIn;
  return session;
}

async function get(key, url, query = {}) {
  const address = `${url}?${new URLSearchParams(query)}`;
  for (let attempt = 0; ; attempt += 1) {
    const session = await open(key);
    const response = await ask(address, {
      headers: { Authorization: `Bearer ${session.access}`, "Accept-Language": "en-US" },
    });
    if (response.status === 401 && attempt === 0) {
      session.accessUntil = 0;
      continue;
    }
    if (response.status === 401) throw new PsnError("key");
    if (response.status === 403) throw new PsnError("denied");
    if (response.status === 404 || response.status === 400) throw new PsnError("missing");
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || data.error) throw new PsnError("denied");
    return data;
  }
}

// Remembers an answer. When PlayStation is away or asks for a pause, the last one is good for another hour.
async function remember(id, life, work) {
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
}

const secure = (url) => (typeof url === "string" && url ? url.replace(/^http:/, "https:") : null);
const platformName = (value) => (value ? String(value).toUpperCase().replace("PSPC", "PC") : null);

export function minutesOf(duration) {
  const [, days, hours, minutes] = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?)?$/.exec(duration ?? "") ?? [];
  return Number(days ?? 0) * 1440 + Number(hours ?? 0) * 60 + Number(minutes ?? 0);
}

function presenceOf(data) {
  const main = data?.primaryPlatformInfo ?? {};
  const game = data?.gameTitleInfoList?.[0];
  return {
    online: (main.onlineStatus ?? data?.onlineStatus) === "online",
    platform: platformName(game?.launchPlatform ?? main.platform),
    seen: main.lastOnlineDate ?? data?.lastOnlineDate ?? data?.lastAvailableDate ?? null,
    game: game ? { name: game.titleName, image: secure(game.conceptIconUrl ?? game.npTitleIconUrl) } : null,
  };
}

function profileOf(data) {
  const avatars = data?.avatars ?? [];
  const size = (wanted) => avatars.find((avatar) => avatar.size === wanted)?.url;
  return {
    name: data?.onlineId ?? null,
    avatar: secure(size("m") ?? size("l") ?? avatars[0]?.url),
    plus: Boolean(data?.isPlus),
  };
}

export const listOf = (value) =>
  (Array.isArray(value) ? value : String(value ?? "").split(","))
    .map((item) => String(item).trim())
    .filter(Boolean)
    .slice(0, MAX_PEOPLE);

const isAll = (names) => names.length === 1 && ["all", "true"].includes(names[0].toLowerCase());

function reader(key) {
  const id = mark(key);
  const keep = (name, life, work) => remember(`${id}:${name}`, life, work);
  return {
    me: () => keep("me", DAY, async () => (await get(key, DEVICES, { includeFields: "device" })).accountId),
    account: (name) =>
      keep(`name:${name.toLowerCase()}`, DAY, async () => {
        const url = `${NAMES}/${encodeURIComponent(name)}/profile2`;
        return (await get(key, url, { fields: "accountId,onlineId" })).profile.accountId;
      }),
    profile: (account) =>
      keep(`profile:${account}`, 6 * HOUR, async () => profileOf(await get(key, `${USERS}/${account}/profiles`))),
    presence: (account) =>
      keep(`presence:${account}`, 50 * SECOND, async () => {
        const query = { type: "primary", platforms: "PS4,PS5,MOBILE_APP,PSPC", withOwnGameTitleInfo: "true" };
        return presenceOf((await get(key, `${PRESENCES}/${account}/basicPresences`, query)).basicPresence);
      }),
    presences: (accounts) =>
      keep(`presences:${accounts.join()}`, 50 * SECOND, async () => {
        const query = {
          type: "primary",
          accountIds: accounts.join(","),
          platforms: "PS4,PS5,MOBILE_APP,PSPC",
          withOwnGameTitleInfo: "true",
        };
        const { basicPresences } = await get(key, `${PRESENCES}/basicPresences`, query);
        return Object.fromEntries((basicPresences ?? []).map((item) => [item.accountId, presenceOf(item)]));
      }),
    trophies: (account) =>
      keep(`trophies:${account}`, 10 * MINUTE, () => get(key, `${TROPHIES}/${account}/trophySummary`)),
    games: (account) =>
      keep(`games:${account}`, 10 * MINUTE, async () => {
        const query = { categories: "ps4_game,ps5_native_game,pspc_game", limit: 10, offset: 0 };
        return ((await get(key, `${GAMES}/${account}/titles`, query)).titles ?? []).map((game) => ({
          name: game.localizedName ?? game.name,
          image: secure(game.localizedImageUrl ?? game.imageUrl),
          minutes: minutesOf(game.playDuration),
          last: game.lastPlayedDateTime ?? null,
        }));
      }),
    friends: () =>
      keep("friends", HOUR, async () => (await get(key, `${USERS}/me/friends`, { limit: 500 })).friends ?? []),
  };
}

// A part that the owner of an account keeps private is left out; it does not take the tile down.
const orNothing = (promise) =>
  promise.catch((error) => {
    if (["denied", "missing"].includes(error.reason)) return null;
    throw error;
  });

async function peopleFrom(read, names) {
  let accounts;
  const unknown = [];
  if (isAll(names)) {
    accounts = (await orNothing(read.friends())) ?? [];
  } else {
    const found = await Promise.all(names.map((name) => orNothing(read.account(name))));
    names.forEach((name, index) => !found[index] && unknown.push(name));
    accounts = [...new Set(found.filter(Boolean))];
  }
  const states = {};
  for (let start = 0; start < accounts.length; start += 100) {
    Object.assign(states, await orNothing(read.presences(accounts.slice(start, start + 100))));
  }
  const online = accounts.filter((account) => states[account]?.online);
  // Of all friends only those online are listed: a name costs one request for each person.
  const shown = (isAll(names) ? online : accounts).slice(0, MAX_PEOPLE);
  const list = await Promise.all(
    shown.map(async (account) => {
      const { name, avatar } = (await orNothing(read.profile(account))) ?? {};
      return { name, avatar, ...(states[account] ?? { online: false, platform: null, seen: null, game: null }) };
    }),
  );
  const rank = (person) => (person.game ? 0 : person.online ? 1 : 2);
  return {
    online: online.length,
    list: list.filter(({ name }) => name).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)),
    unknown,
  };
}

export async function readPsn({ key, player, friends, games }) {
  if (typeof key !== "string" || !key.trim()) throw new PsnError("key");
  const secret = key.trim();
  const read = reader(secret);
  const wanted = String(player ?? "").trim();
  const since = firstUse(secret);
  const account = await (wanted ? read.account(wanted) : read.me());
  const names = listOf(friends);
  const count = games === undefined || games === "" ? 3 : Math.min(10, Math.max(0, Math.trunc(Number(games)) || 0));
  const [profile, presence, trophies, played, people] = await Promise.all([
    orNothing(read.profile(account)),
    orNothing(read.presence(account)),
    orNothing(read.trophies(account)),
    count > 0 ? orNothing(read.games(account)) : null,
    names.length > 0 ? peopleFrom(read, names) : null,
  ]);
  const until = Math.min(since + KEY_LIFE, sessions.get(secret)?.refreshUntil || Infinity);
  const earned = trophies?.earnedTrophies;
  return {
    player: { name: wanted || null, avatar: null, plus: null, ...profile, ...presence },
    trophies: earned
      ? {
          level: Number(trophies.trophyLevel),
          progress: trophies.progress,
          platinum: earned.platinum,
          gold: earned.gold,
          silver: earned.silver,
          bronze: earned.bronze,
          total: earned.platinum + earned.gold + earned.silver + earned.bronze,
        }
      : null,
    games: (played ?? []).slice(0, count),
    people,
    keyDays: Math.max(0, Math.floor((until - Date.now()) / DAY)),
  };
}
