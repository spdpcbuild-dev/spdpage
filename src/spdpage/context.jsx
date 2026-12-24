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
  const latest = useRef(initial?.appearance);
  const timer = useRef(null);
  const themeContext = useContext(ThemeContext);
  const setMode = themeContext?.setTheme;
  const mode = themeContext?.theme;

  const themes = useMemo(() => initial?.themes ?? [], [initial]);
  const theme = themes.find((item) => item.id === appearance?.theme);
  const active = Boolean(theme);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("spdpage", active);
    root.dataset.spIcons = appearance?.icons ?? "";
    root.dataset.spLayout = appearance?.layout ?? "";
  }, [active, appearance?.icons, appearance?.layout]);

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

  const save = useCallback(async () => {
    setStatus("saving");
    try {
      const result = await request("/api/spdpage/appearance", json("PUT", latest.current));
      if (result.status === 401) {
        setAccess(result.data.access ?? "locked");
        setStatus(null);
      } else {
        setStatus(result.ok ? "saved" : "saveFailed");
      }
    } catch {
      setStatus("offline");
    }
  }, []);

  // The page changes at once; sliders are saved after they stop moving.
  const change = useCallback(
    (values) => {
      latest.current = normalizeAppearance({ ...latest.current, ...values }, latest.current);
      setAppearance(latest.current);
      clearTimeout(timer.current);
      timer.current = setTimeout(save, 500);
    },
    [save],
  );

  const enterPassword = useCallback(
    async (password, create) => {
      try {
        const result = await request("/api/spdpage/session", json("POST", { password, create }));
        if (!result.ok) return result.data.result ?? "offline";
        setAccess("open");
        await save();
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
    async (file) => {
      setStatus("uploading");
      try {
        const result = await request("/api/spdpage/wallpaper", { method: "POST", body: file });
        if (result.status === 401) {
          setAccess(result.data.access ?? "locked");
          setStatus(null);
        } else if (result.ok) {
          setUploads(result.data.uploads);
          change({ wallpaper: `upload:${result.data.name}` });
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
        if (latest.current.wallpaper === `upload:${name}`) change({ wallpaper: "theme" });
      } catch {
        setStatus("offline");
      }
    },
    [change],
  );

  const value = useMemo(
    () =>
      appearance
        ? {
            available: true,
            active,
            appearance,
            theme,
            themes,
            uploads,
            configWallpaper: initial.configWallpaper,
            access,
            status,
            change,
            loadAccess,
            enterPassword,
            lock,
            upload,
            removeUpload,
          }
        : inactive,
    [
      active,
      appearance,
      theme,
      themes,
      uploads,
      initial,
      access,
      status,
      change,
      loadAccess,
      enterPassword,
      lock,
      upload,
      removeUpload,
    ],
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}
