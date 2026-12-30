// What needs a look: tiles, hosts and disks report it here and the mark beside the page name lists it.
// It stays in the browser; the diagnostic report does not contain it.
import { useEffect, useMemo, useSyncExternalStore } from "react";

const reported = new Map();
const listeners = new Set();
const none = [];
let snapshot = none;

function publish() {
  snapshot = [...reported.values()].flat();
  listeners.forEach((notify) => notify());
}
const subscribe = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};
export const useReported = () =>
  useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => none,
  );

// A reason is { kind: "bad" | "wait", text: key of a text, value: anything to put after it }.
export function useAttention(group, name, reasons) {
  const list = JSON.stringify(reasons.filter(Boolean));
  useEffect(() => {
    const own = JSON.parse(list);
    if (!name || !own.length) return undefined;
    const id = Symbol(name);
    reported.set(
      id,
      own.map((reason) => ({ ...reason, group, name })),
    );
    publish();
    return () => {
      reported.delete(id);
      publish();
    };
  }, [group, name, list]);
}

const states = { auth: "bad", down: "bad", expiry: "wait" };
export const reasonOf = (state) => states[state] && { kind: states[state], text: `diag_${state}` };

// A widget that hides its errors stays quiet here too.
export function useWidgetAttention(widget, reasons) {
  useAttention(widget.service_group, widget.service_name, widget.hide_errors ? none : reasons);
}

const full = ({ used, total }) => (total > 0 ? (used / total) * 100 : 0);

export function hostReasons(hosts) {
  return (hosts ?? []).flatMap((host) => {
    const about = (kind, text, value) => ({ kind, text, value, host: host.name });
    if (!host.online) return [about("bad", "offlineHost")];
    return [
      host.temperature >= host.warnTemperature && about("wait", "temperature", `${Math.round(host.temperature)}°C`),
      ...(host.disks ?? [])
        .filter((disk) => full(disk) >= host.warnDisk)
        .map((disk) => about("wait", "attentionDisk", `${disk.name} ${Math.round(full(disk))}%`)),
      ...(host.smart?.drives ?? [])
        .filter(({ level }) => level === "warn" || level === "fail")
        .map((drive) =>
          about(drive.level === "fail" ? "bad" : "wait", `drive_${drive.level}`, drive.model || drive.name),
        ),
    ].filter(Boolean);
  });
}

// One row for each tile or host, the worst first; the same words twice are said once.
export function rowsOf(reasons) {
  const rows = new Map();
  reasons.forEach(({ host, group, name, kind, text, value }) => {
    const id = JSON.stringify(host === undefined ? [group, name] : [host]);
    const row = rows.get(id) ?? { id, host, group, name: host ?? name, kind, reasons: [] };
    if (kind === "bad") row.kind = "bad";
    if (!row.reasons.some((other) => other.text === text && other.value === value)) row.reasons.push({ text, value });
    rows.set(id, row);
  });
  return [...rows.values()].sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "bad" ? -1 : 1));
}

const abouts = { attentionStuck: "downloads", ext_pending: "requests" };
const aboutOf = ({ host, text }) => (host === undefined ? (abouts[text] ?? "apps") : "hosts");

// "watched" are the kinds chosen in the settings.
export function useAttentionRows(hosts, watched) {
  const tiles = useReported();
  return useMemo(
    () => rowsOf([...hostReasons(hosts), ...tiles].filter((reason) => watched.includes(aboutOf(reason)))),
    [hosts, tiles, watched],
  );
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
