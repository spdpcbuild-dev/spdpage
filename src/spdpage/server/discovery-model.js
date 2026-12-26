import { createHash } from "crypto";
import { isIP } from "net";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const integer = (value, fallback, min, max) => {
  const number = Number(value);
  return Number.isInteger(number) ? Math.min(max, Math.max(min, number)) : fallback;
};
const flag = (value, fallback) => (typeof value === "boolean" ? value : fallback);

function safeNotifyUrl(value) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash)
      return "";
    return url.href.slice(0, 500);
  } catch {
    return "";
  }
}

export function normalizeDiscovery(input = {}) {
  return {
    enabled: flag(input.enabled, false),
    minutes: integer(input.minutes, 5, 1, 1440),
    bookmarks: flag(input.bookmarks, true),
    addHours: integer(input.addHours, 0, 0, 72),
    group: typeof input.group === "string" && input.group.trim() ? input.group.trim().slice(0, 120) : "Discovered",
    widgets: ["off", "suggest", "auto"].includes(input.widgets) ? input.widgets : "suggest",
    widgetGroup: typeof input.widgetGroup === "string" ? input.widgetGroup.trim().slice(0, 120) : "",
    notifyUrl: safeNotifyUrl(input.notifyUrl),
    cleanup: flag(input.cleanup, false),
    cleanupHours: integer(input.cleanupHours, 168, 1, 168),
    cleanupUnreachable: flag(input.cleanupUnreachable, false),
  };
}

export const discoveryId = (sourceId, dns) =>
  createHash("sha256").update(sourceId).update("\0").update(dns).digest("hex").slice(0, 32);

export function hostname(href) {
  try {
    const url = new URL(href);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return null;
  }
}

export function endpointOf(href) {
  try {
    const url = new URL(href);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    return `${url.hostname}:${url.port || (url.protocol === "https:" ? 443 : 80)}`;
  } catch {
    return null;
  }
}

export const directRoot = (href) => {
  try {
    const url = new URL(href);
    if (url.pathname !== "/" || url.search || url.hash || !isIP(url.hostname.replace(/^\[|\]$/g, ""))) return null;
    return endpointOf(href);
  } catch {
    return null;
  }
};

export const emptyDiscovery = () => ({ records: {}, initialized: false, last: null, history: [], notices: [] });

// All decisions take a single source snapshot and fresh local inventory. No IO in this function.
// An unknown health reading is never equivalent to false.
export function reconcile(previous, snapshot, inventory, settings, health, now, options = {}) {
  const state = structuredClone(previous);
  const actions = [];
  const records = Object.values(state.records);
  const bookmarks = inventory.filter(({ kind }) => kind === "bookmarks");
  const present = new Set(snapshot.present);
  const seen = new Set();
  const ready = new Set();
  const firstScan = !state.initialized;
  const manual = new Set(options.add ?? []);
  for (const app of snapshot.applications) {
    const former = records.find(
      (record) =>
        record.sourceId === app.sourceId &&
        !seen.has(record.id) &&
        record.aliases.some((alias) => app.aliases.includes(alias)),
    );
    let id = former?.id ?? discoveryId(app.sourceId, app.dns);
    // The old primary alias can later point to a different application while its original record
    // survives under another alias. Never reuse that record's ownership marker.
    if (!former && state.records[id]) id = discoveryId(app.sourceId, `${app.dns}\0${app.upstream?.address ?? app.url}`);
    const record = state.records[id] ?? {
      id,
      sourceId: app.sourceId,
      firstReady: null,
      managed: false,
      suppressed: false,
      baseline: firstScan,
    };
    Object.assign(record, {
      aliases: app.aliases,
      dns: app.dns,
      url: app.url,
      upstream: app.upstream,
      metadata: app.metadata,
      lastSeen: now,
    });
    state.records[id] = record;
    seen.add(id);
    // An exact root IP shortcut is a conversion candidate. Adding a second DNS bookmark
    // before the owner can approve the change would duplicate that application.
    const existing = bookmarks.find(
      (entry) =>
        entry.managed === id ||
        app.aliases.includes(hostname(entry.href)) ||
        (app.upstream && directRoot(entry.href) === app.upstream.address),
    );
    if (record.managed && !bookmarks.some((entry) => entry.managed === id) && !record.archivedAt)
      record.suppressed = true;
    if (existing) {
      record.matched = true;
      if (existing.managed === id) record.managed = true;
    } else record.matched = false;

    const available = app.upstream ? health.upstream[app.upstream.address] : app.reachable;
    record.available = available === true;
    if (record.available) {
      record.firstReady ??= now;
      ready.add(id);
    }
    const explicit = manual.has(id) || (options.addAll && record.baseline);
    const due = record.firstReady !== null && now - record.firstReady >= settings.addHours * HOUR;
    if (
      !existing &&
      !record.suppressed &&
      !record.archivedAt &&
      (record.available || (manual.has(id) && !app.upstream)) &&
      (explicit || (settings.bookmarks && !record.baseline && due))
    ) {
      actions.push({ type: "add", id, app });
      record.managed = true;
      record.baseline = false;
      record.matched = true;
    }
  }

  for (const record of Object.values(state.records)) {
    if (record.sourceId !== snapshot.sourceId) continue;
    const matched = seen.has(record.id);
    // A changed matcher or unsupported route is presence, but never proof of absence.
    const exists = matched || record.aliases.some((alias) => present.has(alias));
    if (!matched) record.available = false;
    const hostOnline = health.host[record.upstream?.address] === true;
    const unreachable = matched && settings.cleanupUnreachable && health.upstream[record.upstream?.address] === false;
    if (!exists && !record.managed && snapshot.complete) record.firstReady = null;
    if (record.archivedAt && now - record.archivedAt >= 30 * DAY) {
      delete record.archive;
      delete record.archivedAt;
      record.suppressed = true;
    }
    if (
      ready.has(record.id) ||
      !settings.cleanup ||
      options.resetAbsence ||
      !snapshot.complete ||
      !hostOnline ||
      !record.managed ||
      record.suppressed ||
      record.archivedAt ||
      (exists && !unreachable)
    ) {
      delete record.absentSince;
      delete record.absentScans;
      continue;
    }
    record.absentSince ??= now;
    record.absentScans = (record.absentScans ?? 0) + 1;
    if (record.absentScans >= 2 && now - record.absentSince >= settings.cleanupHours * HOUR) {
      actions.push({ type: "archive", id: record.id });
      record.archivedAt = now;
      record.matched = false;
      delete record.absentSince;
      delete record.absentScans;
    }
  }
  state.initialized = true;
  return { state, actions };
}

export function resetAbsence(state) {
  Object.values(state.records).forEach((record) => {
    delete record.absentSince;
    delete record.absentScans;
  });
}
