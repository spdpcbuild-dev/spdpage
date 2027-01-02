import { createContext, useContext, useMemo, useState, useSyncExternalStore } from "react";

// A tile owns its collectors even while its portal is closed. No process-wide cache,
// disk storage or credentials: its data is discarded with the tile/connection.
const ChartSessions = createContext(null);

function createStore(initial) {
  let snapshot = initial;
  const listeners = new Set();
  return {
    get: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set: (update) => {
      const next = update(snapshot);
      if (next === snapshot) return;
      snapshot = next;
      listeners.forEach((listener) => listener());
    },
  };
}

export function ChartSessionsProvider({ children }) {
  const [sessions] = useState(() => new Map());
  return <ChartSessions.Provider value={sessions}>{children}</ChartSessions.Provider>;
}

export function useChartSession(slot, identity, initial) {
  const sessions = useContext(ChartSessions);
  const local = useMemo(() => ({ identity, store: createStore(initial) }), [identity, initial]);
  const store = useMemo(() => {
    if (!sessions) return local.store;
    const known = sessions.get(slot);
    if (known?.identity === identity) return known.store;
    const next = { identity, store: createStore(initial) };
    sessions.set(slot, next);
    return next.store;
  }, [sessions, slot, identity, initial, local]);
  const value = useSyncExternalStore(store.subscribe, store.get, store.get);
  return { value, set: store.set, shared: Boolean(sessions) };
}

export const useHasChartSession = () => useContext(ChartSessions) !== null;
