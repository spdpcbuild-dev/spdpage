// "Since the last visit": this browser remembers when the page was last seen. After a longer break a new visit begins,
// and what the server knows about the time between is news until it is cleared or the next visit comes.
import { useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";

const MINUTE = 60_000;
export const BREAK = 30 * MINUTE;
const storageKey = "spdpage-visit";

let kept = {};
function read() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? {};
  } catch {
    return kept;
  }
}
function write(visit) {
  kept = visit;
  try {
    localStorage.setItem(storageKey, JSON.stringify(visit));
  } catch {
    // it is then remembered until the page is closed
  }
  return visit;
}

export function visited(visit, now) {
  const { seen, since = null, cleared = [] } = visit;
  if (seen && now - seen > BREAK) return { seen: now, since: seen, cleared: [] };
  return { seen: now, since, cleared };
}

export const idOf = ({ kind, group, name, host, disk }) => JSON.stringify([kind, group, name, host, disk]);

export function useNews(on, about) {
  const [visit, setVisit] = useState({});
  useEffect(() => {
    if (!on) return undefined;
    const note = () => !document.hidden && setVisit(write(visited(read(), Date.now())));
    note();
    const timer = setInterval(note, MINUTE);
    const other = ({ key }) => key === storageKey && setVisit(read()); // cleared in another tab
    document.addEventListener("visibilitychange", note);
    window.addEventListener("storage", other);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", note);
      window.removeEventListener("storage", other);
    };
  }, [on]);
  const { since, cleared } = visit;
  const { data } = useSWR(on && since ? `/api/spdpage/news?since=${since}` : null, { refreshInterval: 5 * MINUTE });
  const news = useMemo(
    () =>
      on && since
        ? (data?.news ?? [])
            .map((item) => ({ ...item, id: idOf(item) }))
            .filter(({ id, kind }) => about.includes(kind) && !cleared.includes(id))
        : [],
    [on, since, cleared, data, about],
  );
  const clear = useCallback((chosen) => {
    const now = read();
    setVisit(write({ ...now, cleared: [...new Set([...(now.cleared ?? []), ...chosen.map(({ id }) => id)])] }));
  }, []);
  return { news, clear };
}
