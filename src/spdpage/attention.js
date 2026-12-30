// What needs a look: tiles and hosts report it here and the mark beside the page name lists it. A short break is not
// reported at all, and what was cleared from the list stays away until it is over and happens again.
// It stays in the browser; the diagnostic report does not contain it.
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
export const CHECK = 5 * MINUTE; // how often the applications are asked whether they work
const UNSEEN = 2 * CHECK; // a longer break in watching does not count as time of a problem
const storageKey = "spdpage-attention";
// These have to last; the others do not go away by themselves, so they are shown at once.
const lasting = ["apps", "widgets", "downloads", "offline", "cpu", "ram", "temperature"];

const reported = new Map();
const listeners = new Set();
const none = [];
let snapshot = none;

function publish() {
  snapshot = [...reported.values()];
  listeners.forEach((notify) => notify());
}
const subscribe = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

// "settled" says that the answer is known, so that the absence of a reason means that all is well.
// A reason is { about: kind from the settings, text: key of a text, value: anything to put after it }.
export function useAttention(source, group, name, settled, reasons) {
  const list = settled ? JSON.stringify(reasons.filter(Boolean)) : null;
  useEffect(() => {
    if (!name || list === null) return undefined;
    const id = Symbol(name);
    const key = JSON.stringify([source, group ?? "", name]);
    reported.set(id, {
      key,
      facts: JSON.parse(list).map((reason) => ({ ...reason, id: `${key}${reason.text}`, group, name })),
    });
    publish();
    return () => {
      reported.delete(id);
      publish();
    };
  }, [source, group, name, list]);
}

// A widget that hides its errors stays quiet here too.
export function useWidgetAttention(widget, state, reasons = none) {
  const failed = ["auth", "down", "expiry"].includes(state) && { about: "widgets", text: `diag_${state}` };
  useAttention(
    "widget",
    widget.service_group,
    widget.service_name,
    state !== "pending" && state !== "empty",
    widget.hide_errors ? none : [failed, ...(state === "ok" ? reasons : none)],
  );
}

const said = {
  offline: () => ({ text: "offlineHost" }),
  cpu: ({ value }) => ({ text: "alertOn_cpu", value: `${value}%` }),
  ram: ({ value }) => ({ text: "alertOn_ram", value: `${value}%` }),
  temperature: ({ value }) => ({ text: "temperature", value: `${value}°C` }),
  disk: ({ disk, value }) => ({ text: "attentionDisk", value: `${disk} ${value}%` }),
  smart: ({ disk, failing }) => ({ text: failing ? "drive_fail" : "drive_warn", value: disk }),
};

export function hostReports(hosts) {
  return (hosts ?? [])
    .filter(({ problems }) => problems)
    .map(({ name, online, problems }) => {
      const key = JSON.stringify(["host", name]);
      return {
        // Of a host that is off only that is known; what was cleared about its disks stays cleared.
        key: online ? key : `${key}offlineHost`,
        facts: problems.map((problem) => {
          const words = said[problem.event](problem);
          const which = problem.disk ?? "";
          return {
            ...words,
            about: problem.event,
            id: `${key}${words.text}${which}`,
            host: name,
            minutes: problem.minutes,
          };
        }),
      };
    });
}

// What is remembered of each problem: time it lasted while watched, when it was last seen, and whether it was cleared.
// Of a number, such as waiting requests, the cleared number is kept: one more is news.
export function remember(ledger, reports, now) {
  const next = Object.fromEntries(Object.entries(ledger).filter(([, { seen }]) => now - seen < 30 * DAY));
  const facts = reports.flatMap((report) => report.facts);
  const present = new Set(facts.map(({ id }) => id));
  Object.keys(next)
    .filter((id) => !present.has(id) && reports.some(({ key }) => id.startsWith(key)))
    .forEach((id) => delete next[id]);
  facts.forEach(({ id, value }) => {
    const { time = 0, seen = now, cleared } = next[id] ?? {};
    const gap = now - seen;
    next[id] = { time: gap > DAY ? 0 : time + (gap > 0 && gap <= UNSEEN ? gap : 0), seen: now };
    if (cleared !== undefined) next[id].cleared = typeof value === "number" ? Math.min(cleared, value) : cleared;
  });
  return next;
}

export function due(ledger, reports, { about, after }) {
  return reports
    .flatMap(({ facts }) => facts)
    .filter((fact) => {
      const { time = 0, cleared } = ledger[fact.id] ?? {};
      if (!about.includes(fact.about)) return false;
      if (cleared !== undefined && !(typeof fact.value === "number" && fact.value > cleared)) return false;
      return !lasting.includes(fact.about) || (fact.minutes ?? time / MINUTE) >= after;
    });
}

// One row for each tile or host; the same words twice are said once.
export function rowsOf(facts) {
  const rows = new Map();
  facts.forEach(({ id: fact, host, group, name, text, value }) => {
    const id = JSON.stringify(host === undefined ? [group, name] : [host]);
    const row = rows.get(id) ?? { id, host, group, name: host ?? name, reasons: [], facts: [] };
    row.facts.push(fact);
    if (!row.reasons.some((other) => other.text === text && other.value === value)) row.reasons.push({ text, value });
    rows.set(id, row);
  });
  return [...rows.values()];
}

let kept = {}; // for a browser that gives no storage
function read() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? {};
  } catch {
    return kept;
  }
}
function write(ledger) {
  kept = ledger;
  try {
    localStorage.setItem(storageKey, JSON.stringify(ledger));
  } catch {
    // it is then remembered until the page is closed
  }
  return ledger;
}

export function useAttentionRows(hosts, about, after) {
  const tiles = useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => none,
  );
  // The hosts come every few seconds, mostly with the same problems.
  const ofHosts = JSON.stringify(hostReports(hosts));
  const reports = useMemo(() => [...JSON.parse(ofHosts), ...tiles], [ofHosts, tiles]);
  const [ledger, setLedger] = useState({});

  useEffect(() => {
    const note = () => setLedger(write(remember(read(), reports, Date.now())));
    note();
    const timer = setInterval(note, MINUTE);
    const other = ({ key }) => key === storageKey && setLedger(read()); // cleared in another tab
    window.addEventListener("storage", other);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", other);
    };
  }, [reports]);

  const rows = useMemo(() => rowsOf(due(ledger, reports, { about, after })), [ledger, reports, about, after]);
  const clear = useCallback(
    (chosen) => {
      // The same trouble can come from two sources, one of them a little later.
      const known = reports.flatMap(({ facts }) => facts);
      const same = ({ host, group, name, text }) => JSON.stringify([host, group, name, text]);
      const listed = new Set(chosen.flatMap(({ facts }) => facts));
      const words = new Set(known.filter(({ id }) => listed.has(id)).map(same));
      const ids = new Set([...listed, ...known.filter((fact) => words.has(same(fact))).map(({ id }) => id)]);
      const values = new Map(reports.flatMap(({ facts }) => facts.map(({ id, value }) => [id, value])));
      const next = Object.entries(read()).map(([id, entry]) => {
        const value = values.get(id);
        return [id, ids.has(id) ? { ...entry, cleared: typeof value === "number" ? value : 0 } : entry];
      });
      setLedger(write(Object.fromEntries(next)));
    },
    [reports],
  );
  return { rows, clear };
}

// Hosts under the button "Other hosts" have to be unfolded before they can be shown.
export const UNFOLD = "spdpage-unfold-hosts";

const find = ({ host, group, name }) => {
  if (host !== undefined) return document.querySelector(`.sp-host[data-host="${CSS.escape(host)}"]`);
  const tile = `.service[data-name="${CSS.escape(name)}"]`;
  return document.querySelector(`[data-list="${CSS.escape(group ?? "")}"] > ${tile}`) ?? document.querySelector(tile);
};

export function showPlace(row) {
  if (row.host !== undefined && !find(row)) window.dispatchEvent(new Event(UNFOLD));
  setTimeout(() => {
    const place = find(row);
    if (!place) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    place.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    place.classList.add("sp-found");
    setTimeout(() => place.classList.remove("sp-found"), 3000);
  }, 50);
}
