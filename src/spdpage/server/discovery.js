import { readFileSync } from "fs";
import { connect, isIP } from "net";
import { join } from "path";

import { discoveryDelivery, sendDiscoveryAlert } from "./alerts";
import { readCaddy, sourceConfigured, sourceErrors } from "./caddy-source";
import { editDiscovery, overview } from "./config-edit";
import { revision, writeFiles } from "./config-files";
import { enrichApplications, readEnrichment } from "./discovery-enrichment";
import {
  directRoot,
  emptyDiscovery,
  endpointOf,
  hostname,
  normalizeDiscovery,
  reconcile,
  resetAbsence,
} from "./discovery-model";
import { hostConfigs, readHosts } from "./hosts";
import { matchName } from "./icons";
import { shared } from "./shared";
import { DATA_DIR, readJson, writeAtomic } from "./store";
import { EditError, parse, protect } from "./yaml-text";

import { whatIs } from "spdpage/link-topics";
import { propose, readLinks } from "spdpage/sort-links";
import options from "spdpage/widget-options.json";

const SETTINGS_FILE = join(DATA_DIR, "discovery-settings.json");
const STATE_FILE = join(DATA_DIR, "discovery-state.json");
const STATE_NAME = "spdpage/discovery-state.json";
const runtime = () => shared("discovery", () => ({ busy: false, first: true }));
const settings = () => normalizeDiscovery(readJson(SETTINGS_FILE) ?? {});
const state = () => {
  try {
    const saved = JSON.parse(readFileSync(STATE_FILE, "utf8"));
    if (
      !saved ||
      !saved.records ||
      typeof saved.records !== "object" ||
      Array.isArray(saved.records) ||
      !Array.isArray(saved.history) ||
      !Array.isArray(saved.notices)
    )
      throw new EditError("invalidState");
    return { ...emptyDiscovery(), ...saved };
  } catch (error) {
    if (error.code === "ENOENT") return emptyDiscovery();
    // Never log a JSON parser excerpt; the file can hold archived widget credentials.
    throw new EditError("invalidState");
  }
};
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const saveState = (value) => writeAtomic(STATE_FILE, json(value), 0o600);
const boundedHistory = (data, item) => {
  data.last = item;
  data.history = [item, ...data.history].slice(0, 40);
};

function saveChanges(changes, next) {
  // The actual edits and their state go through the editor's undo history in a single batch.
  if (Object.keys(changes).length) writeFiles({ ...changes, [STATE_NAME]: json(next) });
  else saveState(next);
}

export function saveDiscovery(input) {
  if (runtime().busy) throw new EditError("changed");
  const next = normalizeDiscovery(input);
  if (next.enabled && !sourceConfigured()) throw new EditError("noSource");
  const previous = settings();
  if (JSON.stringify(previous) !== JSON.stringify(next)) {
    const nextState = state();
    resetAbsence(nextState);
    saveState(nextState);
  }
  writeAtomic(SETTINGS_FILE, json(next), 0o600);
  return publicDiscovery();
}

// TCP only, literal IPs from the trusted mounted config, no redirects and no response bodies.
function probe(upstream) {
  if (!upstream?.url) return Promise.resolve(null);
  const url = new URL(upstream.url);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const port = Number(url.port || (url.protocol === "https:" ? 443 : 80));
  if (!isIP(host)) return Promise.resolve(null);
  return new Promise((resolve) => {
    const socket = connect({ host, port });
    const finish = (answer) => {
      socket.destroy();
      resolve(answer);
    };
    socket.setTimeout(1500);
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.once("timeout", () => finish(false));
  });
}

async function healthOf(snapshot, previous, hosts, healthyHosts = []) {
  const upstreams = [
    ...new Map(
      [...snapshot.applications, ...Object.values(previous.records)]
        .filter(({ upstream }) => upstream)
        .map(({ upstream }) => [upstream.address, upstream]),
    ).values(),
  ];
  const upstream = {};
  // Limit parallel connections. No monitoring of containers that lack a Caddy route.
  const current = new Set(snapshot.applications.map(({ upstream: target }) => target?.address));
  const pending = upstreams.filter(({ address }) => current.has(address));
  for (let offset = 0; offset < pending.length; offset += 12) {
    await Promise.all(
      pending.slice(offset, offset + 12).map(async (target) => {
        upstream[target.address] = await probe(target);
      }),
    );
  }
  const host = {};
  const configurations = await hostConfigs();
  const readings = hosts ?? (await readHosts());
  upstreams.forEach((target) => {
    const ip = hostname(target.url);
    const matches = configurations
      .map((item, index) => ({ index, ip: hostname(item.url) }))
      .filter((item) => item.ip === ip);
    // A monitor on a different IP, a DNS-only monitor or a locally monitored container is not proof of host health.
    if (matches.length === 1)
      host[target.address] = readings.find(({ id }) => id === matches[0].index)?.online === true;
    else if (!matches.length && healthyHosts.includes(ip)) host[target.address] = true;
  });
  return { upstream, host };
}

const prettyName = (app) =>
  app.dns
    .split(".")[0]
    .split("-")
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
const abbr = (name) => {
  const words = name.split(/\s+/);
  return (
    words.length >= 2
      ? words
          .map((word) => word[0])
          .join("")
          .slice(0, 3)
      : name.slice(0, 3)
  ).toUpperCase();
};

function details(app, current, config) {
  const name = app.metadata?.service && matchName(app.metadata.service) ? app.metadata.service : prettyName(app);
  const { groups, links } = readLinks(current.bookmarks);
  const found = whatIs({ name, href: app.url });
  const candidate = { key: "candidate", from: -1, name, topic: found?.topic ?? null };
  const id = propose(
    { groups, links: [...links, candidate] },
    links.map(({ name: former }) => former),
  ).candidate;
  const existing = groups[id]?.name;
  const icon = matchName(name);
  return { name, abbr: abbr(name), icon: icon ? `${icon}.png` : "mdi-link-variant", group: existing ?? config.group };
}

function widgetFor(app) {
  const names = [app.dns.split(".")[0], app.metadata?.service, app.metadata?.container]
    .filter(Boolean)
    .map((value) => value.toLowerCase().replace(/[^a-z0-9]/g, ""));
  // Only an exact registered application name (or title), never a fuzzy match on a similarly named service.
  const found = Object.entries(options).filter(([id, option]) =>
    [id, option.title].some((value) => names.includes(value.toLowerCase().replace(/[^a-z0-9]/g, ""))),
  );
  if (found.length !== 1 || !app.upstream || !found[0][1].options?.some(({ name }) => name === "url")) return null;
  const [type, option] = found[0];
  const required = (option.options ?? []).filter((field) => !field.optional);
  return { type, url: app.upstream.url, complete: required.every(({ name: key }) => key === "url") };
}

function fillComments(entries, applications) {
  for (const entry of entries) {
    const matches = applications.filter((app) => app.aliases.includes(hostname(entry.href)));
    if (matches.length !== 1 || !matches[0].upstream) continue;
    const comment = matches[0].upstream.address;
    const { data } = entry;
    if (data.spdpageCommentOverride) continue;
    if (data.spdpageAutoComment !== undefined && data.comment !== data.spdpageAutoComment) {
      entry.set("spdpageAutoComment", undefined);
      entry.set("spdpageCommentOverride", true);
      continue;
    }
    if (data.comment && data.comment !== data.spdpageAutoComment) continue;
    if (data.comment !== comment) {
      entry.set("comment", comment);
      entry.set("spdpageAutoComment", comment);
    }
  }
}

function addWidget(edit, record, group, supplied = {}) {
  const proposal = record.widget;
  if (!proposal || !group || !proposal.url) return false;
  const definition = options[proposal.type];
  if (!definition) return false;
  const known = edit
    .inventory()
    .find(
      (entry) =>
        entry.kind === "services" &&
        (entry.managed === record.id ||
          record.aliases.includes(hostname(entry.href)) ||
          endpointOf(entry.data.widget?.url) === endpointOf(proposal.url)),
    );
  if (known?.data.widget) return known.data.widget.type === proposal.type;
  // Never add a second, singular widget alongside a user's multi-widget configuration.
  if (known?.data.widgets) return false;
  const values = { url: proposal.url };
  for (const field of definition.options ?? []) {
    if (field.name === "url") continue;
    const input = supplied[field.name];
    if (typeof input === "string" && input.trim()) {
      const value = input.trim().slice(0, 2000);
      if (field.kind === "number") {
        if (!Number.isFinite(Number(value))) return false;
        values[field.name] = Number(value);
      } else if (field.kind === "boolean") {
        if (!["true", "false"].includes(value)) return false;
        values[field.name] = value === "true";
      } else if (field.kind === "yaml") {
        values[field.name] = parse(protect(value)).toJS();
      } else values[field.name] = value;
    } else if (!field.optional) return false;
  }
  if (known) {
    // Don't claim ownership of a user's pre-existing tile just because a widget was added to it.
    known.set("widget", { type: proposal.type, ...values });
    known.set("spdpageDiscoveryWidgetId", record.id);
  } else
    edit.add("services", group, record.name, {
      href: record.url,
      icon: record.icon,
      comment: record.upstream?.address,
      spdpageAutoComment: record.upstream?.address,
      spdpageDiscoveryId: record.id,
      widget: { type: proposal.type, ...values },
    });
  return true;
}

// Keep delivery-only events separate from the editable bookmark suggestions in the GUI.
function enqueue(next, type, name) {
  const notice = { name, ...discoveryDelivery([type]) };
  if (!Object.keys(notice.delivery).length) return;
  next.outbox = [notice, ...(next.outbox ?? [])].slice(0, 100);
}

function applyScan(edit, result, snapshot, current, config, now) {
  const { state: next, actions } = result;
  fillComments(edit.inventory(), snapshot.applications);
  const inventory = edit.inventory();
  for (const record of Object.values(next.records)) {
    // Refresh an unanswered proposal when the upstream moves. A stale IP may now
    // serve an unrelated application, so never reuse credentials with it.
    if (record.widget && !record.widgetDecision) {
      record.widget.url = record.lastSeen === now ? (record.upstream?.url ?? null) : null;
    }
    record.conversions =
      record.lastSeen === now && record.upstream && record.conversionDecision !== "rejected"
        ? inventory
            .filter(
              ({ href, kind }) =>
                directRoot(href) === record.upstream.address &&
                !inventory.some((entry) => entry.kind === kind && record.aliases.includes(hostname(entry.href))),
            )
            .map(({ kind, group, name }) => ({ kind, group, name }))
        : [];
  }
  for (const action of actions) {
    const record = next.records[action.id];
    if (action.type === "add") {
      const { group, ...info } = details(action.app, current, config);
      if (
        edit
          .inventory()
          .some((entry) => entry.kind === "bookmarks" && entry.group === group && entry.name === info.name)
      )
        info.name = `${info.name} (${action.app.dns})`.slice(0, 120);
      // The record is durable, and the marker travels with the entry if the user later renames or moves it.
      edit.add("bookmarks", group, info.name, {
        href: action.app.url,
        abbr: info.abbr,
        icon: info.icon,
        ...(action.app.upstream
          ? { comment: action.app.upstream.address, spdpageAutoComment: action.app.upstream.address }
          : {}),
        spdpageDiscoveryId: record.id,
      });
      Object.assign(record, { ...info, group, widget: config.widgets === "off" ? null : widgetFor(action.app) });
      if (
        record.widget &&
        config.widgets === "auto" &&
        record.widget.complete &&
        addWidget(edit, record, config.widgetGroup)
      )
        record.widgetDecision = "accepted";
      next.notices.unshift({
        id: record.id,
        created: now,
        name: record.name,
        group,
        widget: record.widget?.type ?? null,
        ...discoveryDelivery([
          "bookmark",
          ...(record.widget ? [record.widgetDecision === "accepted" ? "widgetAdded" : "widgetAvailable"] : []),
        ]),
      });
    } else if (action.type === "archive") {
      record.archive = edit.inventory().flatMap((entry) => {
        if (entry.managed === record.id) return [entry.remove()];
        if (entry.managedWidget === record.id) return [entry.takeWidget()].filter(Boolean);
        return [];
      });
      if (record.archive.length) enqueue(next, "archived", record.name);
    }
  }
  next.notices = next.notices.slice(0, 100);
  return next;
}

async function deliver(next) {
  for (const notice of [...(next.outbox ?? []), ...next.notices]) {
    for (const [channel, item] of Object.entries(notice.delivery ?? {})) {
      if (item.done || item.tries >= 3 || (item.last && Date.now() - item.last < 60_000)) continue;
      // Record the attempt before sending. An interrupted HTTP request has an unknown outcome and is not retried.
      item.tries += 1;
      item.last = Date.now();
      item.done = true;
      saveState(next);
      const problem = await sendDiscoveryAlert(channel, notice, settings().notifyUrl);
      if (problem) item.done = false;
      saveState(next);
    }
  }
  if (next.outbox?.length) {
    next.outbox = next.outbox.filter((notice) =>
      Object.values(notice.delivery).some((item) => !item.done && item.tries < 3),
    );
    saveState(next);
  }
}

export function publicDiscovery() {
  const current = settings();
  let data;
  try {
    data = state();
  } catch {
    data = emptyDiscovery();
    data.last = { at: Date.now(), status: "invalidState" };
  }
  const records = Object.values(data.records);
  const entries = overview().bookmarks.flatMap(({ name: group, items = [] }) =>
    items.map((item) => ({ ...item, group })),
  );
  return {
    settings: current,
    revision: revision(),
    configured: sourceConfigured(),
    busy: runtime().busy,
    last: data.last,
    history: data.history,
    pending: (data.last?.status === "ok" ? records : [])
      .filter(
        (record) => !record.matched && !record.suppressed && !record.archivedAt && record.lastSeen === data.last?.at,
      )
      .map(({ id, dns, url, upstream, firstReady, baseline, metadata, available }) => ({
        id,
        dns,
        url,
        address: upstream?.address,
        firstReady,
        baseline,
        metadata,
        available,
      })),
    archive: records
      .filter(
        ({ archivedAt, archive }) =>
          archivedAt && Date.now() - archivedAt < 30 * 24 * 60 * 60 * 1000 && archive?.length,
      )
      .map(({ id, name, archivedAt }) => ({ id, name, archivedAt })),
    conversions:
      data.last?.status !== "ok"
        ? []
        : records.flatMap(({ id, dns, conversions }) => (conversions ?? []).map((entry) => ({ id, dns, ...entry }))),
    notices: data.notices.map(({ id, name, group, created, widget }) => {
      const entry = entries.find(({ managed }) => managed === id);
      const record = data.records[id];
      return {
        id,
        name: entry?.name ?? name,
        group: entry?.group ?? group,
        created,
        widget,
        url: entry?.main?.href,
        proposal:
          entry && data.last?.status === "ok" && record?.widget?.url && !record.widgetDecision && !record.archivedAt
            ? record.widget
            : null,
      };
    }),
  };
}

export async function scanDiscovery(now = Date.now(), { force = false, add, addAll, hosts } = {}) {
  const run = runtime();
  const config = settings();
  if (!config.enabled || !sourceConfigured()) return force ? publicDiscovery() : null;
  const before = state();
  if (
    run.busy ||
    !config.enabled ||
    !sourceConfigured() ||
    (!force && before.last && now - before.last.at < config.minutes * 60_000)
  )
    return force ? publicDiscovery() : null;
  run.busy = true;
  try {
    const snapshot = readCaddy();
    const enrichment = await readEnrichment();
    snapshot.applications = enrichApplications(snapshot.applications, enrichment.entries);
    const health = await healthOf(snapshot, before, hosts, enrichment.healthyHosts);
    // Read the latest state and YAML after the async probes; no stale editor paths or file writes.
    const current = overview();
    if (Object.keys(current.broken).length) throw new Error("invalidDashboard");
    const { changes, result } = editDiscovery((edit) => {
      const fresh = state();
      const plan = reconcile(fresh, snapshot, edit.inventory(), config, health, now, {
        add,
        addAll,
        resetAbsence: run.first || fresh.last?.status !== "ok" || (fresh.exportSince ?? null) !== snapshot.since,
      });
      plan.state.exportSince = snapshot.since;
      return applyScan(edit, plan, snapshot, current, config, now);
    });
    boundedHistory(result, {
      at: now,
      status: "ok",
      found: snapshot.applications.length,
      ...(Object.values(health.host).includes(false) ? { hostOffline: true } : {}),
      ...(!snapshot.complete ? { partial: true } : {}),
    });
    // Never retry a stale scan error after the source has recovered.
    if (result.outbox) result.outbox = result.outbox.filter((notice) => !notice.types.includes("scanError"));
    saveChanges(changes, result);
    run.first = false;
    await deliver(result);
  } catch (error) {
    const failed = state();
    resetAbsence(failed);
    if (!failed.last || failed.last.status === "ok") enqueue(failed, "scanError");
    boundedHistory(failed, {
      at: now,
      status:
        sourceErrors.includes(error.message) || error.message === "invalidDashboard" ? error.message : "scanFailed",
    });
    saveState(failed);
    await deliver(failed);
  } finally {
    run.busy = false;
  }
  return force ? publicDiscovery() : null;
}

export async function discoveryAction(input) {
  if (runtime().busy || input.revision !== revision()) throw new EditError("changed");
  const next = state();
  const record = next.records[input.id];
  if (input.action !== "undoComments" && !record) throw new EditError("shape");
  const { changes } = editDiscovery((edit) => {
    if (
      input.action === "convert" &&
      next.last?.status === "ok" &&
      record.lastSeen === next.last.at &&
      record.upstream &&
      record.conversions?.some(
        ({ kind, group, name }) => kind === input.kind && group === input.group && name === input.name,
      )
    ) {
      const chosen = edit
        .inventory()
        .filter(
          ({ kind, group, name, href }) =>
            kind === input.kind &&
            group === input.group &&
            name === input.name &&
            directRoot(href) === record.upstream.address,
        );
      if (chosen.length !== 1) throw new EditError("changed");
      const [entry] = chosen;
      if (edit.inventory().some((other) => other.kind === entry.kind && record.aliases.includes(hostname(other.href))))
        throw new EditError("exists");
      entry.set("href", record.url);
      enqueue(next, "converted", entry.name);
      if (!entry.data.comment) {
        entry.set("comment", record.upstream.address);
        entry.set("spdpageAutoComment", record.upstream.address);
      } else if (!String(entry.data.comment).includes(record.upstream.address)) {
        entry.set("comment", `${entry.data.comment} · ${record.upstream.address}`);
        entry.set("spdpageAutoComment", undefined);
        entry.set("spdpageCommentOverride", true);
      }
      record.conversions = record.conversions.filter(
        ({ kind, group, name }) => kind !== input.kind || group !== input.group || name !== input.name,
      );
    } else if (input.action === "undoComments") {
      for (const entry of edit.inventory()) {
        if (entry.data.spdpageAutoComment === undefined) continue;
        if (entry.data.comment === entry.data.spdpageAutoComment) entry.set("comment", undefined);
        entry.set("spdpageAutoComment", undefined);
        entry.set("spdpageCommentOverride", true);
      }
    } else if (input.action === "restore" && record.archive?.length) {
      if (Date.now() - record.archivedAt >= 30 * 24 * 60 * 60 * 1000) throw new EditError("shape");
      if (
        edit
          .inventory()
          .some(
            ({ kind, managed, href }) =>
              managed === record.id || (kind === "bookmarks" && record.aliases.includes(hostname(href))),
          )
      )
        throw new EditError("exists");
      record.archive.forEach((item) => {
        if (item.kind !== "widget") edit.restore(item);
        else {
          const candidates = edit.inventory().filter(({ kind, href }) => kind === "services" && href === item.href);
          if (candidates.length !== 1 || candidates[0].data.widget) throw new EditError("exists");
          // Restore only the archived widget into the original shortcut, leaving its other settings alone.
          candidates[0].restoreWidget(item);
        }
      });
      delete record.archive;
      delete record.archivedAt;
      record.suppressed = false;
      record.matched = true;
      resetAbsence(next);
    } else if (input.action === "rejectWidget" && record.widget) record.widgetDecision = "rejected";
    else if (
      input.action === "addWidget" &&
      next.last?.status === "ok" &&
      record.lastSeen === next.last.at &&
      !record.archivedAt &&
      edit.inventory().some((entry) => entry.kind === "bookmarks" && entry.managed === record.id) &&
      record.widget?.url &&
      record.widget.url === input.expectedUrl &&
      !record.widgetDecision &&
      addWidget(edit, record, typeof input.group === "string" ? input.group.trim().slice(0, 120) : "", input.values)
    ) {
      record.widgetDecision = "accepted";
      enqueue(next, "widgetAdded", record.name);
    } else throw new EditError("shape");
  });
  saveChanges(changes, next);
  if (next.outbox?.length) {
    const run = runtime();
    run.busy = true;
    try {
      await deliver(next);
    } finally {
      run.busy = false;
    }
  }
  return publicDiscovery();
}
