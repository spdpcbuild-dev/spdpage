import { useEffect, useState, useSyncExternalStore } from "react";

import { CHECK } from "./attention";

export const SELDOM = 6 * CHECK; // for long lists, which say little about the state of an application
const mounted = new Map();
const listeners = new Set();
const empty = [];
let snapshot = empty;
function publish() {
  snapshot = Array.from(mounted.values());
  listeners.forEach((notify) => notify());
}
function subscribe(notify) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}
// Caller remounts this hook on configuration change. Only accepted actual SWR responses record time.
export function useReadTimes(endpoints) {
  const [revision] = useState(() => Math.random().toString(36).slice(2));
  const [times, setTimes] = useState({});
  const record = (endpoint, accepted) => (data) => {
    if (!accepted(data)) return;
    const at = Date.now();
    setTimes((old) => ({ ...old, [endpoint]: at }));
  };
  const answers = endpoints.map((endpoint) => times[endpoint]);
  return {
    record,
    revision,
    // Settings of one question, so its accepted answers are noted.
    watch: (endpoint, accepted, every = CHECK) => ({
      onSuccess: record(endpoint, accepted),
      diagnosticRevision: revision,
      refreshInterval: (data) => (accepted(data) ? every : CHECK),
    }),
    lastSuccess: answers.length && answers.every(Number.isFinite) ? Math.min(...answers) : null,
  };
}
// A separate entry per mounted tile; never store names, URLs or raw responses here.
export function useWidgetMonitor(type, state, lastSuccess = null) {
  useEffect(() => {
    const id = Symbol(type);
    mounted.set(id, { type, state, lastSuccess });
    publish();
    return () => {
      mounted.delete(id);
      publish();
    };
  }, [type, state, lastSuccess]);
}
export function useWidgetSnapshot() {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => empty,
  );
}
