import { useEffect, useSyncExternalStore } from "react";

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

// One entry per mounted tile, including multiple instances of the same integration.
export function useWidgetMonitor(type, state) {
  useEffect(() => {
    const id = Symbol(type);
    mounted.set(id, { type, state });
    publish();
    return () => {
      mounted.delete(id);
      publish();
    };
  }, [type, state]);
}

export function useWidgetSnapshot() {
  return useSyncExternalStore(subscribe, () => snapshot, () => empty);
}
