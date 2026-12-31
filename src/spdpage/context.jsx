import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ThemeContext } from "utils/contexts/theme";

import { normalizeAppearance } from "./defaults";

const inactive = { active: false };

export const AppearanceContext = createContext(inactive);

export function useAppearance() {
  return useContext(AppearanceContext);
}

export async function request(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { "X-SPDpage": "1", ...options.headers } });
  let data = {};
  try {
    data = await response.json();
  } catch {
    // an empty answer is fine
  }
  return { ok: response.ok, status: response.status, data };
}

const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const only = (values, names) => Object.fromEntries(names.map((name) => [name, values[name]]));

// How the search field looks among the header widgets.
export const rowSearch = (appearance) => (appearance?.searchPlace === "row" ? appearance.searchSize : "off");

export function wallpaperUrls(choice, theme, configWallpaper) {
  let name = choice;
  if (name === "theme") {
    if (!theme?.wallpaper) return null;
    if (theme.wallpaper.includes(".")) {
      const url = `${theme.base}/${theme.wallpaper}`;
      return { wide: url, tall: url };
    }
    name = `builtin:${theme.wallpaper}`;
  }
  if (name === "config") return configWallpaper ? { wide: configWallpaper, tall: configWallpaper } : null;
  if (name.startsWith("upload:")) {
    const url = `/api/spdpage/wallpaper/${name.slice(7)}`;
    return { wide: url, tall: url };
  }
  if (name.startsWith("builtin:")) {
    const base = `/spdpage/wallpapers/${name.slice(8)}`;
    return { wide: `${base}.webp`, tall: `${base}-portrait.webp` };
  }
  return null;
}

export function AppearanceProvider({ initial, children }) {
  const [appearance, setAppearance] = useState(initial?.appearance);
  const [uploads, setUploads] = useState(initial?.uploads ?? []);
  const [access, setAccess] = useState(null);
  const [status, setStatus] = useState(null);
  // How long a problem lasts before it is reported; kept with the notifications, see server/alerts.js.
  const [alertMinutes, setAlertMinutes] = useState(initial?.alertMinutes ?? 15);
  const [saved, setSaved] = useState(initial?.appearance);
  const [previous, setPrevious] = useState({}); // what the last saving of each setting replaced
  const latest = useRef(initial?.appearance);
  const stored = useRef(initial?.appearance);
  const themeContext = useContext(ThemeContext);
  const setMode = themeContext?.setTheme;
  const mode = themeContext?.theme;

  const [draft, setDraft] = useState(null); // a theme in the editor: { mode, css, wallpaper }
  const themes = useMemo(() => initial?.themes ?? [], [initial]);
  const chosen = themes.find((item) => item.id === appearance?.theme);
  const draftMode = draft?.mode;
  const theme = useMemo(() => {
    const shown = chosen ?? (draftMode ? themes[0] : undefined);
    return shown && draftMode ? { ...shown, mode: draftMode } : shown;
  }, [chosen, draftMode, themes]);
  const active = Boolean(theme);
  const dirty = JSON.stringify(appearance) !== JSON.stringify(saved);

  const show = useCallback((next) => {
    latest.current = next;
    setAppearance(next);
  }, []);
  const keep = useCallback((next) => {
    stored.current = next;
    setSaved(next);
  }, []);

  const searchInRow = rowSearch(appearance);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("spdpage", active);
    root.dataset.spIcons = appearance?.icons ?? "";
    root.dataset.spLayout = appearance?.layout ?? "";
    root.dataset.spSearch = searchInRow ?? "";
    root.dataset.spTiles = appearance?.tiles ?? "";
    root.style.setProperty("--sp-scale-set", (appearance?.scale ?? 100) / 100);
  }, [active, appearance?.icons, appearance?.layout, searchInRow, appearance?.tiles, appearance?.scale]);

  useEffect(() => {
    if (theme && setMode && mode !== theme.mode) setMode(theme.mode);
  }, [theme, mode, setMode]);

  const loadAccess = useCallback(async () => {
    try {
      const { data } = await request("/api/spdpage/session");
      setAccess(data.access ?? "locked");
    } catch {
      setStatus("offline");
    }
  }, []);

  // With names, only those settings are saved and the other changes stay a preview.
  const store = useCallback(
    async (names, undoing) => {
      setStatus("saving");
      const before = latest.current;
      const old = stored.current;
      const sent = names ? { ...stored.current, ...only(before, names) } : before;
      try {
        const result = await request("/api/spdpage/appearance", json("PUT", sent));
        if (result.status === 401) {
          setAccess(result.data.access ?? "locked");
          setStatus("needPassword");
        } else if (result.ok) {
          const next = result.data.appearance;
          keep(next);
          setUploads(result.data.uploads);
          setPrevious((known) => {
            const changed = { ...known };
            for (const name of names ?? Object.keys(next)) {
              if (undoing) delete changed[name];
              else if (JSON.stringify(old[name]) !== JSON.stringify(next[name])) changed[name] = old[name];
            }
            // An own wallpaper that was replaced is gone from the server.
            const wall = String(changed.wallpaper ?? "");
            if (wall.startsWith("upload:") && !result.data.uploads.includes(wall.slice(7))) delete changed.wallpaper;
            return changed;
          });
          // Closing the panel meanwhile put the old look back; a newer choice stays a preview.
          if (latest.current === before && !names) show(next);
          else if (!document.querySelector(".sp-panel")) show(next);
          else if (names) show({ ...latest.current, ...only(next, names) });
          setStatus("saved");
        } else setStatus("saveFailed");
      } catch {
        setStatus("offline");
      }
    },
    [keep, show],
  );
  const save = useCallback(() => store(), [store]);
  // The word that something was saved belongs to the page of the settings where it happened.
  const forgetStatus = useCallback(() => setStatus((now) => (now === "saved" ? null : now)), []);
  const saveOnly = useCallback((names) => store(names), [store]);

  // Brings back and saves what these settings were before their last saving.
  const undoOnly = useCallback(
    (names) => {
      const known = names.filter((name) => name in previous);
      show({ ...latest.current, ...only(previous, known) });
      return store(known, true);
    },
    [previous, show, store],
  );

  // Only a preview: nothing is stored until save.
  const change = useCallback(
    (values) => {
      show(normalizeAppearance({ ...latest.current, ...values }, latest.current));
      setStatus(null);
    },
    [show],
  );

  const discard = useCallback(() => {
    show(stored.current);
    setStatus(null);
  }, [show]);
  const discardOnly = useCallback(
    (names) => {
      show({ ...latest.current, ...only(stored.current, names) });
      setStatus(null);
    },
    [show],
  );

  const enterPassword = useCallback(
    async (password, create, code) => {
      try {
        const result = await request(
          "/api/spdpage/session",
          json("POST", { password, create, ...(create && { code }) }),
        );
        if (!result.ok) return result.data.result ?? "offline";
        setAccess("open");
        if (latest.current !== stored.current) await save();
        else setStatus(null);
        return "ok";
      } catch {
        return "offline";
      }
    },
    [save],
  );

  const lock = useCallback(async () => {
    await request("/api/spdpage/session", { method: "DELETE" }).catch(() => {});
    await loadAccess();
  }, [loadAccess]);

  const upload = useCallback(
    async (source) => {
      setStatus("uploading");
      try {
        const options = typeof source === "string" ? json("POST", { url: source }) : { method: "POST", body: source };
        const result = await request("/api/spdpage/wallpaper", options);
        if (result.status === 401) {
          setAccess(result.data.access ?? "locked");
          setStatus(null);
        } else if (result.ok) {
          setUploads(result.data.uploads);
          change({ wallpaper: `upload:${result.data.name}` });
          setStatus(null);
        } else setStatus("uploadFailed");
      } catch {
        setStatus("offline");
      }
    },
    [change],
  );

  const removeUpload = useCallback(
    async (name) => {
      try {
        const result = await request(`/api/spdpage/wallpaper/${name}`, { method: "DELETE" });
        if (!result.ok) return;
        setUploads(result.data.uploads);
        // The server falls back to the theme's wallpaper by itself.
        const gone = `upload:${name}`;
        const unchanged = latest.current === stored.current;
        if (stored.current.wallpaper === gone) keep({ ...stored.current, wallpaper: "theme" });
        if (unchanged) show(stored.current);
        else if (latest.current.wallpaper === gone) change({ wallpaper: "theme" });
      } catch {
        setStatus("offline");
      }
    },
    [change, keep, show],
  );

  const value = useMemo(
    () =>
      appearance
        ? {
            available: true,
            active,
            alertMinutes,
            setAlertMinutes,
            appearance,
            theme,
            themes,
            draft,
            setDraft,
            uploads,
            configWallpaper: initial.configWallpaper,
            access,
            status,
            dirty,
            saved,
            previous,
            saveOnly,
            undoOnly,
            discardOnly,
            change,
            save,
            forgetStatus,
            discard,
            loadAccess,
            enterPassword,
            lock,
            upload,
            removeUpload,
          }
        : inactive,
    [
      alertMinutes,
      active,
      appearance,
      theme,
      themes,
      draft,
      uploads,
      initial,
      access,
      status,
      dirty,
      saved,
      previous,
      saveOnly,
      undoOnly,
      discardOnly,
      change,
      save,
      forgetStatus,
      discard,
      loadAccess,
      enterPassword,
      lock,
      upload,
      removeUpload,
    ],
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}
