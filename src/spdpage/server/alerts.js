// Notifications about hosts through ntfy, Discord and Telegram. Settings with their tokens stay in
// config/spdpage/alerts.json, closed to other users; the browser only learns that a token is saved.
import { join } from "path";

import { alertText } from "spdpage/server/alert-texts";
import { SAVED, shared } from "spdpage/server/shared";
import { DATA_DIR, readJson, writeAtomic } from "spdpage/server/store";
import { EditError } from "spdpage/server/yaml-text";
import { getSettings } from "utils/config/config";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");
const FILE = join(DATA_DIR, "alerts.json");
const STATE_FILE = join(DATA_DIR, "alerts-state.json");
const TIMEOUT = 10_000;
const KEEP_TRYING = 60; // messages wait through about an hour without internet

export const events = ["offline", "temperature", "disk", "smart", "recovery"];
export const secretFields = { ntfy: ["token"], discord: ["url"], telegram: ["token"] };
export const defaults = {
  events: { offline: true, temperature: true, disk: true, smart: true, recovery: true },
  minutes: 3,
  ntfy: { on: false, url: "https://ntfy.sh", topic: "", token: "" },
  discord: { on: false, url: "" },
  telegram: { on: false, token: "", chat: "" },
};
const channels = Object.keys(secretFields);

const patterns = {
  ntfy: { url: /^https?:\/\/[^\s]+$/, topic: /^[\w-]{1,64}$/, token: /^[\w-]{0,200}$/ },
  discord: { url: /^https:\/\/(\w+\.)?discord(app)?\.com\/api\/(v\d+\/)?webhooks\/\d+\/[\w-]+$/ },
  telegram: { token: /^\d+:[\w-]{20,}$/, chat: /^(-?\d+|@\w+)$/ },
};

// Values that are missing or of the wrong kind fall back; a saved token is kept when the form sends its mark.
export function normalize(input, saved = defaults) {
  const source = input && typeof input === "object" ? input : {};
  const minutes = Math.round(Number(source.minutes ?? saved.minutes));
  const result = {
    events: Object.fromEntries(
      events.map((name) => [
        name,
        typeof source.events?.[name] === "boolean" ? source.events[name] : saved.events[name],
      ]),
    ),
    minutes: Number.isFinite(minutes) ? Math.min(60, Math.max(1, minutes)) : defaults.minutes,
  };
  channels.forEach((channel) => {
    result[channel] = Object.fromEntries(
      Object.keys(defaults[channel]).map((key) => {
        const value = source[channel]?.[key];
        if (key === "on") return [key, typeof value === "boolean" ? value : saved[channel].on];
        if (typeof value !== "string" || value === SAVED) return [key, saved[channel][key]];
        return [key, value.trim().slice(0, 500)];
      }),
    );
  });
  return result;
}

function check(settings, only) {
  channels
    .filter((channel) => (only ? channel === only : settings[channel].on))
    .forEach((channel) =>
      Object.entries(patterns[channel]).forEach(([key, pattern]) => {
        if (!pattern.test(settings[channel][key])) throw new EditError("alertField", `${channel}.${key}`);
      }),
    );
}

// A channel whose token did not come along with a backup is switched off instead of failing every minute.
export function withoutIncomplete(settings) {
  channels.forEach((channel) => {
    const complete = Object.entries(patterns[channel]).every(([key, pattern]) => pattern.test(settings[channel][key]));
    if (!complete) settings[channel].on = false;
  });
  return settings;
}

export const readAlerts = () => normalize(readJson(FILE));

export function publicAlerts(settings = readAlerts()) {
  const result = structuredClone(settings);
  Object.entries(secretFields).forEach(([channel, names]) =>
    names.forEach((name) => {
      if (result[channel][name]) result[channel][name] = SAVED;
    }),
  );
  return result;
}

export function saveAlerts(input) {
  const next = normalize(input, readAlerts());
  check(next);
  writeAtomic(FILE, `${JSON.stringify(next, null, 2)}\n`, 0o600);
  return next;
}

const requests = {
  ntfy: ({ url, topic, token }, title, lines, urgent) => [
    url,
    {
      topic,
      title,
      message: lines.join("\n"),
      priority: urgent ? 4 : 3,
      tags: [urgent ? "warning" : "white_check_mark"],
    },
    token ? { Authorization: `Bearer ${token}` } : {},
  ],
  discord: ({ url }, title, lines) => [
    url,
    { content: `**${title}**\n${lines.join("\n")}`.slice(0, 1900), allowed_mentions: { parse: [] } },
  ],
  telegram: ({ token, chat }, title, lines) => [
    `https://api.telegram.org/bot${token}/sendMessage`,
    { chat_id: chat, text: `${title}\n${lines.join("\n")}`.slice(0, 4000) },
  ],
};

// Returns null, or the reason it failed. The address holds the token for some services, so it is never logged.
async function send(channel, settings, title, lines, urgent) {
  const [url, body, headers = {}] = requests[channel](settings[channel], title, lines, urgent);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (response.ok) return null;
    return `HTTP ${response.status}`;
  } catch (error) {
    return error?.cause?.code ?? error?.name ?? "error";
  }
}

const language = () => {
  try {
    return getSettings()?.language;
  } catch {
    return "en";
  }
};
const title = () => {
  try {
    return String(getSettings()?.title || "SPDpage").slice(0, 100);
  } catch {
    return "SPDpage";
  }
};

export async function testAlert(channel, input) {
  if (!channels.includes(channel)) throw new EditError("shape");
  const settings = normalize(input, readAlerts());
  check(settings, channel);
  return send(channel, settings, title(), [alertText("test", language())], false);
}

const emptyState = () => ({ active: {}, pending: {}, waiting: [], tries: 0, sent: {}, problem: {} });
const state = () => shared("alerts", () => ({ ...emptyState(), ...readJson(STATE_FILE) }));

export function alertStatus() {
  const { active, sent, problem } = state();
  return { active: Object.values(active).map(({ text }) => text), sent, problem };
}

const percent = (disk) => (disk.total > 0 && disk.used !== null ? Math.floor((disk.used / disk.total) * 100) : null);

// Every condition with its state now: true is a problem, false is fine, null means "cannot tell, keep as it was".
// A small distance below the limit is needed before a problem counts as over, so a value at the limit does not flicker.
export function conditions(hosts, active = {}) {
  return hosts.flatMap((host) => {
    const name = host.name || "SPDpage";
    const list = [
      {
        key: `offline|${name}`,
        event: "offline",
        bad: !host.online,
        on: "offline",
        off: "online",
        values: { host: name },
      },
    ];
    const judge = (key, value, limit, margin) => {
      if (!host.online || !Number.isFinite(value)) return null;
      return value >= (active[key] ? limit - margin : limit);
    };
    const hot = `temperature|${name}`;
    list.push({
      key: hot,
      event: "temperature",
      bad: judge(hot, host.temperature, host.warnTemperature, 3),
      on: "temperature",
      off: "cooled",
      values: { host: name, value: Math.round(host.temperature), limit: host.warnTemperature },
    });
    (host.disks ?? []).forEach((disk) => {
      const key = `disk|${name}|${disk.path}`;
      const value = percent(disk);
      list.push({
        key,
        event: "disk",
        bad: judge(key, value ?? Number.NaN, host.warnDisk, 1),
        on: "disk",
        off: "freed",
        values: { host: name, disk: disk.name ?? disk.path, value, limit: host.warnDisk },
      });
    });
    (host.smart?.drives ?? []).forEach((drive) => {
      list.push({
        key: `smart|${name}|${drive.name}`,
        event: "smart",
        bad: drive.level === "unknown" ? null : drive.level !== "ok",
        on: drive.level === "fail" ? "failing" : "wearing",
        off: "healthy",
        values: { host: name, disk: [drive.name, drive.model].filter(Boolean).join(", ") },
      });
    });
    return list;
  });
}

export async function checkAlerts(hosts, now = Date.now()) {
  const settings = readAlerts();
  const data = state();
  const before = JSON.stringify([data.active, data.waiting, data.sent, data.problem]);
  const used = channels.filter((channel) => settings[channel].on);
  if (!used.length) {
    // Nothing to send to: start afresh when a channel is added.
    Object.assign(data, emptyState());
  } else {
    const list = conditions(hosts, data.active);
    const known = new Set(list.map(({ key }) => key));
    // A disk of a host that is off is not in the list now, but it is not gone either.
    const off = hosts.flatMap((host) => {
      const name = host.name || "SPDpage";
      if (!host.online) return [`disk|${name}|`, `smart|${name}|`];
      return host.smart?.problem ? [`smart|${name}|`] : [];
    });
    [data.active, data.pending].forEach((group) =>
      Object.keys(group)
        .filter((key) => !known.has(key) && !off.some((start) => key.startsWith(start)))
        .forEach((key) => delete group[key]),
    );
    list.forEach(({ key, event, bad, on, off: over, values }) => {
      if (!settings.events[event]) {
        delete data.active[key];
        delete data.pending[key];
        return;
      }
      if (bad === null) return;
      if (!bad) {
        delete data.pending[key];
        if (!data.active[key]) return;
        delete data.active[key];
        if (settings.events.recovery) data.waiting.push({ text: alertText(over, language(), values), urgent: false });
        return;
      }
      if (data.active[key]) return;
      data.pending[key] ??= now;
      if (now - data.pending[key] < (settings.minutes - 1) * 60_000 - 5000) return;
      delete data.pending[key];
      const text = alertText(on, language(), values);
      data.active[key] = { since: now, text };
      data.waiting.push({ text, urgent: true });
    });
    if (data.waiting.length) {
      const lines = data.waiting.map(({ text }) => text);
      const urgent = data.waiting.some((item) => item.urgent);
      const results = await Promise.all(used.map((channel) => send(channel, settings, title(), lines, urgent)));
      used.forEach((channel, index) => {
        if (results[index]) {
          data.problem[channel] = results[index];
          logger.error("Notification through %s failed: %s", channel, results[index]);
        } else {
          delete data.problem[channel];
          data.sent[channel] = now;
        }
      });
      data.tries += 1;
      if (results.includes(null) || data.tries >= KEEP_TRYING) {
        data.waiting = [];
        data.tries = 0;
      }
    }
  }
  if (JSON.stringify([data.active, data.waiting, data.sent, data.problem]) !== before) {
    const { active, waiting, sent, problem } = data;
    writeAtomic(STATE_FILE, JSON.stringify({ active, waiting, sent, problem }), 0o600);
  }
}

// Discovery uses the same delivery adapters; neither an upstream address nor a source URL is included.
const discoveryLines = {
  en: ["Discovered", "Added to", "Widget available"],
  pl: ["Wykryto", "Dodano do", "Dostępny widget"],
  de: ["Erkannt", "Hinzugefügt zu", "Widget verfügbar"],
  es: ["Detectado", "Añadido a", "Widget disponible"],
  fr: ["Détecté", "Ajouté à", "Widget disponible"],
  it: ["Rilevato", "Aggiunto a", "Widget disponibile"],
};
export const activeDiscoveryChannels = () => {
  const settings = readAlerts();
  return channels.filter((channel) => settings[channel].on);
};
export async function sendDiscoveryAlert(channel, notice, link = "") {
  const settings = readAlerts();
  if (!channels.includes(channel) || !settings[channel].on) return null;
  const [detected, added, available] = discoveryLines[String(language()).slice(0, 2)] ?? discoveryLines.en;
  const clean = (value) =>
    String(value)
      .replace(
        /https?:\/\/\S+|\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b|\[[a-f0-9:]+\](?::\d+)?|\b(?:[a-z0-9-]+\.)+[a-z0-9-]+\b/gi,
        "[…]",
      )
      .slice(0, 120);
  return send(
    channel,
    settings,
    "SPDpage",
    [
      `${detected}: ${clean(notice.name)}`,
      `${added}: ${clean(notice.group)}`,
      ...(notice.widget ? [`${available}: ${clean(notice.widget)}`] : []),
      ...(link ? [link] : []),
    ],
    false,
  );
}
