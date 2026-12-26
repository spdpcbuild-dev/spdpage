import { describe, expect, it } from "vitest";

import { emptyDiscovery, normalizeDiscovery, reconcile, resetAbsence } from "./discovery-model";

const HOUR = 3600000;
const app = {
  sourceId: "caddy-file",
  dns: "photos.example.test",
  aliases: ["photos.example.test"],
  url: "https://photos.example.test",
  upstream: { address: "192.0.2.1:8080", url: "http://192.0.2.1:8080" },
};
const other = { ...app, dns: "other.example.test", aliases: ["other.example.test"], url: "https://other.example.test" };
const snapshot = (...apps) => ({
  sourceId: "caddy-file",
  applications: apps,
  present: apps.flatMap(({ aliases }) => aliases),
  complete: true,
});
const health = { upstream: { "192.0.2.1:8080": true }, host: { "192.0.2.1:8080": true } };
const settings = normalizeDiscovery({ enabled: true, cleanup: true, cleanupHours: 1 });
const first = () => reconcile(emptyDiscovery(), snapshot(app), [], settings, health, 0);
const accepted = () => reconcile(first().state, snapshot(app), [], settings, health, 1, { addAll: true });
const inventory = (id) => [{ kind: "bookmarks", managed: id, href: app.url }];
describe("discovery decisions", () => {
  it("keeps the first scan pending until accepted, then avoids duplicates", () => {
    expect(first().actions).toEqual([]);
    const done = accepted();
    expect(done.actions).toHaveLength(1);
    const id = done.actions[0].id;
    expect(reconcile(done.state, snapshot(app), inventory(id), settings, health, 2).actions).toEqual([]);
  });
  it("adds only a missing bookmark, even with an existing widget; waits across serialized state", () => {
    const known = first().state;
    const wait = { ...settings, addHours: 2 };
    const services = [{ kind: "services", href: other.url }];
    const pending = reconcile(known, snapshot(app, other), services, wait, health, 1);
    expect(pending.actions).toEqual([]);
    const end = reconcile(
      JSON.parse(JSON.stringify(pending.state)),
      snapshot(app, other),
      services,
      wait,
      health,
      2 * HOUR + 1,
    );
    expect(end.actions).toMatchObject([{ type: "add", app: other }]);
  });
  it("does not recreate a removed managed bookmark", () => {
    const done = accepted();
    const gone = reconcile(done.state, snapshot(app), [], settings, health, 2);
    expect(gone.actions).toEqual([]);
    expect(Object.values(gone.state.records)[0].suppressed).toBe(true);
  });
  it("requires confirmed absence, healthy host and elapsed time and resets after interruption", () => {
    const done = accepted();
    const entries = inventory(done.actions[0].id);
    const absent = snapshot(other);
    const cleanup = { ...settings, bookmarks: false };
    let next = reconcile(done.state, absent, entries, cleanup, health, 10);
    expect(next.actions).toEqual([]);
    resetAbsence(next.state);
    next = reconcile(next.state, absent, entries, cleanup, health, HOUR + 10);
    expect(next.actions).toEqual([]);
    const offline = { ...health, host: {} };
    next = reconcile(next.state, absent, entries, cleanup, offline, HOUR * 2 + 10);
    expect(next.actions).toEqual([]);
    next = reconcile(next.state, absent, entries, cleanup, health, HOUR * 3 + 10);
    next = reconcile(next.state, absent, entries, cleanup, health, HOUR * 4 + 10);
    expect(next.actions).toMatchObject([{ type: "archive", id: done.actions[0].id }]);
  });
  it("leaves a route that cannot be interpreted and an unavailable host alone", () => {
    const done = accepted();
    const entries = inventory(done.actions[0].id);
    const partial = { ...snapshot(other), complete: false };
    const next = reconcile(done.state, partial, entries, { ...settings, bookmarks: false }, health, HOUR * 9);
    expect(next.actions).toEqual([]);
  });
});

describe("two-host lifecycle", () => {
  const second = {
    ...app,
    dns: "photos-2.example.test",
    aliases: ["photos-2.example.test"],
    url: "https://photos-2.example.test",
    upstream: { address: "192.0.2.2:8080", url: "http://192.0.2.2:8080" },
  };
  const both = {
    upstream: { ...health.upstream, [second.upstream.address]: true },
    host: { ...health.host, [second.upstream.address]: true },
  };
  it("keeps similar DNS names on different hosts separate and does not recreate a renamed bookmark", () => {
    const initial = { ...emptyDiscovery(), initialized: true };
    const result = reconcile(initial, snapshot(app, second), [], settings, both, 1);
    expect(result.actions).toHaveLength(2);
    const entries = result.actions.map(({ id, app: route }) => ({
      kind: "bookmarks",
      managed: id,
      href: route.url,
      name: "Custom",
      group: "Personal",
    }));
    expect(entries[0].managed).not.toBe(entries[1].managed);
    const restarted = JSON.parse(JSON.stringify(result.state));
    const retry = reconcile(restarted, snapshot(second, app), entries, settings, both, HOUR);
    expect(retry.actions).toEqual([]);
  });

  it("resets the addition timer after a confirmed route removal, but not after a restart", () => {
    const delayed = { ...settings, addHours: 2 };
    const waiting = reconcile(first().state, snapshot(app, second), [], delayed, both, 1);
    const absent = reconcile(waiting.state, snapshot(app), [], delayed, both, HOUR);
    const returned = reconcile(absent.state, snapshot(app, second), [], delayed, both, 3 * HOUR);
    expect(returned.actions).toEqual([]);
    const restarted = JSON.parse(JSON.stringify(returned.state));
    expect(reconcile(restarted, snapshot(app, second), [], delayed, both, 5 * HOUR).actions).toMatchObject([
      { type: "add", app: second },
    ]);
  });

  it("only archives an unreachable route after opt-in and a continuous confirmed outage on a healthy host", () => {
    const done = accepted();
    const entries = inventory(done.actions[0].id);
    const down = { ...health, upstream: { [app.upstream.address]: false } };
    const optedIn = { ...settings, cleanupUnreachable: true };
    let next = reconcile(done.state, snapshot(app), entries, settings, down, HOUR);
    next = reconcile(next.state, snapshot(app), entries, settings, down, 2 * HOUR);
    expect(next.actions).toEqual([]);
    next = reconcile(next.state, snapshot(app), entries, optedIn, down, 3 * HOUR);
    next = reconcile(next.state, snapshot(app), entries, optedIn, health, 4 * HOUR);
    expect(next.actions).toEqual([]);
    next = reconcile(next.state, snapshot(app), entries, optedIn, down, 5 * HOUR);
    next = reconcile(next.state, snapshot(app), entries, optedIn, { ...down, host: {} }, 6 * HOUR);
    expect(next.actions).toEqual([]);
    next = reconcile(next.state, snapshot(app), entries, optedIn, down, 7 * HOUR);
    expect(next.actions).toEqual([]);
    next = reconcile(next.state, snapshot(app), entries, optedIn, down, 8 * HOUR);
    expect(next.actions).toEqual([{ type: "archive", id: done.actions[0].id }]);
  });
});
