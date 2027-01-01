import { useRouter } from "next/router";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSWRConfig } from "swr";

import { request, useAppearance } from "./context";
import { displayOrder } from "./order";

const inactive = { editing: false };

export { displayOrder };
export const EditorContext = createContext(inactive);

export const useEditor = () => useContext(EditorContext);

const errors = {
  changed: "errChanged",
  yaml: "errYaml",
  name: "errName",
  exists: "errExists",
  write: "errWrite",
  nothing: "errNothing",
  shape: "errShape",
  secret: "errSecret",
  dozzleCredentials: "errDozzleCredentials",
  backupPassword: "errBackupPassword",
  notBackup: "errNotBackup",
  tooLarge: "errTooLarge",
  short: "short",
  tooManyHosts: "errTooManyHosts",
  tooManyPages: "errTooManyPages",
  slug: "errSlug",
  slugTaken: "errSlugTaken",
  noFiles: "errNoFiles",
  tooManyThemes: "errTooManyThemes",
};

const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

function findGroup(items, name) {
  for (const item of items) {
    if (item.group && item.name === name) return item;
    const inner = item.group && findGroup(item.items, name);
    if (inner) return inner;
  }
  return null;
}

function findEntry(items, group, name, href) {
  for (const item of items) {
    if (item.group && item.name === group) {
      const found = item.items.find(
        (child) => !child.group && child.name === name && (href === undefined || child.main?.href === href),
      );
      if (found) return found;
    }
    if (item.group) {
      const inner = findEntry(item.items, group, name, href);
      if (inner) return inner;
    }
  }
  return null;
}

export function EditorProvider({ children }) {
  const { access, loadAccess, available } = useAppearance();
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ page: "home" });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const loading = useRef(null);
  // Only the main page has an EditorProvider. Recognize an existing unlocked session on reload.
  useEffect(() => {
    if (available) loadAccess();
  }, [available, loadAccess]);

  const load = useCallback(async () => {
    if (!loading.current) {
      loading.current = (async () => {
        const result = await request("/api/spdpage/config").catch(() => null);
        if (result?.ok) {
          setData(result.data);
          return result.data;
        }
        if (result?.status === 401) await loadAccess();
        else setError({ key: "offline" });
        return null;
      })().finally(() => {
        loading.current = null;
      });
    }
    return loading.current;
  }, [loadAccess]);

  // Show the new configuration without reloading the page.
  const refreshPage = useCallback(async () => {
    try {
      const { data: current } = await request("/api/hash");
      if (current.hash) localStorage.setItem("hash", current.hash);
    } catch {
      // the page then reloads itself when it next notices the change
    }
    await router.replace(router.asPath, undefined, { scroll: false });
    await Promise.all([
      ...["/api/services", "/api/bookmarks", "/api/widgets", "/api/validate"].map((key) => mutate(key)),
      mutate((key) => typeof key === "string" && key.startsWith("/api/spdpage/hosts")),
      // Editor probes still use legacy, unversioned addresses. Drop stale results after saving.
      mutate(
        (key) =>
          typeof key === "string" &&
          /^(?:\/api\/spdpage\/(?:extended|netdata)|\/api\/services\/proxy)\?/.test(key) &&
          !new URLSearchParams(key.split("?")[1]).has("revision"),
        undefined,
        { revalidate: true },
      ),
    ]);
  }, [mutate, router]);

  const send = useCallback(
    async (url, options, quiet) => {
      setBusy(true);
      setError(null);
      try {
        const result = await request(url, options);
        if (result.ok) {
          if (!quiet) await refreshPage();
          return result.data;
        }
        if (result.status === 401) await loadAccess();
        else {
          setError({
            key: errors[result.data.error] ?? "errWrite",
            detail: result.data.detail,
            code: result.data.error,
          });
          if (result.data.error === "changed") await load();
        }
      } catch {
        setError({ key: "offline" });
      } finally {
        setBusy(false);
      }
      return null;
    },
    [load, loadAccess, refreshPage],
  );

  const run = useCallback(
    async (change) => {
      const result = await send("/api/spdpage/config", json("POST", { ...change, revision: data?.revision }));
      if (result) setData(result);
      return result;
    },
    [data, send],
  );

  // Dropped tiles and sections. What comes from Docker labels is not in the files and stays where it is.
  const moveService = useCallback(
    async (from, to) => {
      const current = data ?? (await load());
      const entry = findEntry(current?.services ?? [], from.group, from.name);
      const group = findGroup(current?.services ?? [], to.group);
      if (!entry || !group) {
        setOpen(true);
        setError({ key: "cannotMove" });
        return;
      }
      const beside = to.name === undefined ? null : findEntry(current.services, to.group, to.name);
      const index = beside ? beside.path.at(-1) + (to.after ? 1 : 0) : group.items.length;
      await run({
        action: "place",
        kind: "services",
        path: entry.path,
        parent: group.path,
        index,
      });
    },
    [data, load, run],
  );

  const moveSection = useCallback(
    async (from, to, after) => {
      const current = data ?? (await load());
      if (!current) return;
      const names = displayOrder(current).filter((name) => name !== from);
      const place = names.indexOf(to);
      if (place < 0) return;
      names.splice(place + (after ? 1 : 0), 0, from);
      await run({ action: "order", names });
    },
    [data, load, run],
  );

  // The size of a section; null for the automatic one.
  const sizeSection = useCallback(
    async (name, values) => {
      if (!(data ?? (await load()))) return;
      await run({ action: "layout", name, values });
    },
    [data, load, run],
  );

  // A header widget dropped beside another one, or into an empty place.
  const moveHeader = useCallback(
    async (index, { side, beside, after }) => {
      const current = data ?? (await load());
      if (!current) return;
      const order = current.widgets.map((item) => item.path[0]).filter((other) => other !== index);
      const place = beside === null ? order.length : order.indexOf(beside) + (after ? 1 : 0);
      order.splice(place, 0, index);
      const rows = order.map((other) => (other === index ? { index: other, side } : { index: other }));
      await run({ action: "arrange", kind: "widgets", rows });
    },
    [data, load, run],
  );

  // For the settings panel, where the configuration may not be loaded yet.
  const setLanguage = useCallback(
    async (language) => {
      const current = await load();
      if (!current) return null;
      const change = {
        action: "general",
        values: { language },
        revision: current.revision,
      };
      const result = await send("/api/spdpage/config", json("POST", change));
      if (result) setData(result);
      return result;
    },
    [load, send],
  );

  const undo = useCallback(async () => {
    const result = await send("/api/spdpage/config", { method: "DELETE" });
    if (result) setData(result);
    return result;
  }, [send]);

  const go = useCallback((next) => {
    setError(null);
    setView((current) => ({
      ...next,
      bookmarkOnly: next.bookmarkOnly ?? (current.bookmarkOnly && next.page !== "home"),
    }));
  }, []);

  const start = useCallback(
    async (next = { page: "home" }) => {
      setEditing(true);
      setOpen(true);
      go({ ...next, bookmarkOnly: false });
      await loadAccess();
      await load();
    },
    [go, load, loadAccess],
  );

  const stop = useCallback(() => {
    setEditing(false);
    setOpen(false);
  }, []);

  const openService = useCallback(
    async (group, name) => {
      const current = data ?? (await load());
      const entry = findEntry(current?.services ?? [], group, name);
      setOpen(true);
      go(entry ? { page: "service", entry } : { page: "home" });
    },
    [data, go, load],
  );

  const openBookmark = useCallback(
    async (group, name, href, focusGroup = false) => {
      if (access !== "open") return;
      const current = await load();
      const entry = findEntry(current?.bookmarks ?? [], group, name, href);
      if (!entry) return;
      setOpen(true);
      go({ page: "bookmark", entry, focusGroup, bookmarkOnly: !editing });
    },
    [access, editing, go, load],
  );

  const openBookmarks = useCallback(async () => {
    if (access !== "open" || !(await load())) return;
    setOpen(true);
    go({ page: "bookmarks", bookmarkOnly: !editing });
  }, [access, editing, go, load]);

  const openHost = useCallback(
    async (name) => {
      const current = data ?? (await load());
      const entry = current?.hosts.find((host) => host.name === name);
      setOpen(true);
      go(entry ? { page: "host", entry } : { page: "hosts" });
    },
    [data, go, load],
  );

  const openHeader = useCallback(
    async (index) => {
      const current = data ?? (await load());
      const entry = current?.widgets.find((item) => item.path[0] === index);
      setOpen(true);
      go(entry ? { page: "header", entry } : { page: "widgets" });
    },
    [data, go, load],
  );

  const value = useMemo(
    () =>
      available
        ? {
            editing,
            open,
            view,
            data,
            error,
            busy,
            access,
            go,
            start,
            stop,
            load,
            refreshPage,
            run,
            setLanguage,
            moveService,
            moveSection,
            sizeSection,
            undo,
            send,
            openService,
            openBookmark,
            openBookmarks,
            openHost,
            moveHeader,
            openHeader,
            close: () => setOpen(false),
          }
        : inactive,
    [
      available,
      editing,
      open,
      view,
      data,
      error,
      busy,
      access,
      go,
      start,
      stop,
      load,
      refreshPage,
      run,
      setLanguage,
      moveService,
      moveSection,
      sizeSection,
      undo,
      send,
      openService,
      openBookmark,
      openBookmarks,
      openHost,
      moveHeader,
      openHeader,
    ],
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}
