import { useEffect, useState } from "react";
import { MdPalette } from "react-icons/md";

import { request, useAppearance } from "../context";
import useText from "../text";

export default function FamilyTheme({ page, onTheme }) {
  const text = useText();
  const { active, appearance, themes, change } = useAppearance();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // The persisted page is authoritative on entry and whenever SWR refreshes it.
  useEffect(() => {
    if (active && (appearance.theme !== page.theme || appearance.wallpaper !== page.wallpaper)) {
      change({ theme: page.theme, wallpaper: page.wallpaper });
    }
  }, [active, appearance?.theme, appearance?.wallpaper, page.theme, page.wallpaper, change]);

  async function select(theme) {
    if (busy || theme === page.theme) return;
    setBusy(true);
    setError(null);
    try {
      const result = await request("/api/spdpage/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "theme", slug: page.slug, theme }),
      });
      if (!result.ok || result.data.theme !== theme) setError("errWrite");
      else await onTheme(theme);
    } catch {
      setError("offline");
    } finally {
      setBusy(false);
    }
  }

  if (!active) return null;
  return (
    <div className="sp-family-theme">
      <label title={text("theme")}>
        <MdPalette aria-hidden="true" />
        <select
          aria-label={text("theme")}
          value={page.theme}
          disabled={busy}
          onChange={(event) => select(event.target.value)}
        >
          {themes.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {busy && <small role="status">{text("saving")}</small>}
      {error && <small role="alert">{text(error)}</small>}
    </div>
  );
}
