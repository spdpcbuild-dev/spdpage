// The theme editor: a few colours and numbers, seen on the page at once, kept as a theme of one's own.
import { useEffect, useState } from "react";

import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import { contrast, ownColours, ownCss, ownFromCss, ownNumbers, starting } from "../own-theme";
import useText from "../text";

import { Card, Pick, Segments, Slider } from "./cards";

const builtin = ["nebula", "planet", "aurora", "eclipse", "dawn", "sahara"];
const url = "/api/spdpage/own-theme";
const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const NEW = "";
const units = { radius: " px" };

const wallOf = (theme) => {
  if (!theme?.wallpaper) return "none";
  return theme.wallpaper.includes(".") ? `file:${theme.wallpaper}` : `builtin:${theme.wallpaper}`;
};

// What a new theme begins with: the colours and the picture of another one.
async function startFrom(theme) {
  let values = theme?.own ?? null;
  if (!values && theme) {
    const css = await fetch(`${theme.base}/theme.css`)
      .then((response) => response.text())
      .catch(() => "");
    values = ownFromCss(css, theme.mode);
  }
  // A picture of another own theme lies in the folder of that theme.
  const wall = wallOf(theme);
  return { name: "", values: values ?? starting, wallpaper: wall.startsWith("file:") ? "none" : wall };
}

function Colour({ label, hint, value, onChange }) {
  const [typed, setTyped] = useState(null); // while it is not a whole colour yet
  return (
    <Card label={label} hint={hint}>
      <input
        type="text"
        className="sp-colour-text"
        aria-label={`${label}, #rrggbb`}
        value={typed ?? value}
        maxLength={7}
        spellCheck="false"
        autoComplete="off"
        onBlur={() => setTyped(null)}
        onChange={(event) => {
          const next = event.target.value.trim().toLowerCase();
          const full = next.startsWith("#") ? next : `#${next}`;
          if (/^#[0-9a-f]{6}$/.test(full)) {
            setTyped(null);
            onChange(full);
          } else setTyped(event.target.value);
        }}
      />
      <input
        type="color"
        className="sp-colour"
        aria-label={label}
        value={value}
        onChange={(event) => {
          setTyped(null);
          onChange(event.target.value);
        }}
      />
    </Card>
  );
}

export default function ThemeForm() {
  const text = useText();
  const { appearance, themes, uploads, change, saveOnly, setDraft } = useAppearance();
  const { send, busy } = useEditor();
  const own = themes.filter((theme) => theme.own);
  const present = themes.find((theme) => theme.id === appearance.theme);
  const [id, setId] = useState(present?.own ? present.id : NEW);
  const [base, setBase] = useState(present?.id ?? themes[0]?.id);
  const [form, setForm] = useState(
    present?.own ? { name: present.name, values: present.own, wallpaper: wallOf(present) } : null,
  );
  const [kept, setKept] = useState(form); // as it is saved; for a new theme as it began
  const [last, setLast] = useState(null); // how to take back the last saving
  const [asked, setAsked] = useState(false);
  const changed = JSON.stringify(form) !== JSON.stringify(kept);

  const begin = (from) =>
    startFrom(themes.find((theme) => theme.id === from)).then((next) => {
      setForm(next);
      setKept(next);
    });

  // A new theme begins with the one shown on the page.
  const empty = !form;
  useEffect(() => {
    if (!empty) return undefined;
    let away = false;
    startFrom(themes.find((theme) => theme.id === base)).then((next) => {
      if (away) return;
      setForm(next);
      setKept(next);
    });
    return () => {
      away = true;
    };
  }, [empty, themes, base]);

  // The preview. It goes away with this page.
  const picture =
    form?.wallpaper.startsWith("file:") && id
      ? "theme" // the picture that is with the theme already
      : form?.wallpaper;
  const css = form ? ownCss(form.values) : null;
  const mode = form?.values.mode;
  const showing = Boolean(form) && (changed || id !== appearance.theme);
  useEffect(() => {
    setDraft(showing ? { css, mode, wallpaper: picture } : null);
  }, [showing, css, mode, picture, setDraft]);
  useEffect(() => () => setDraft(null), [setDraft]);

  if (!form) return null;
  const { values } = form;
  const set = (next) => setForm((current) => ({ ...current, values: { ...current.values, ...next } }));

  const open = (next) => {
    setLast(null);
    setAsked(false);
    setId(next);
    const theme = own.find((item) => item.id === next);
    if (!theme) {
      begin(base);
      return;
    }
    const saved = { name: theme.name, values: theme.own, wallpaper: wallOf(theme) };
    setForm(saved);
    setKept(saved);
    change({ theme: theme.id, wallpaper: "theme" });
    saveOnly(["theme", "wallpaper"]);
  };

  const wear = async (look) => {
    change(look);
    await saveOnly(["theme", "wallpaper"]);
  };

  const save = async (event) => {
    event.preventDefault();
    const look = { theme: appearance.theme, wallpaper: appearance.wallpaper };
    const result = await send(url, json("POST", { id: id || null, ...form }));
    if (!result) return;
    const file = form.wallpaper.startsWith("upload:") ? `file:${form.wallpaper.slice(7)}` : form.wallpaper;
    const saved = { ...form, wallpaper: file };
    setLast({ id: result.id, before: id ? kept : null, look });
    setId(result.id);
    setForm(saved);
    setKept(saved);
    await wear({ theme: result.id, wallpaper: "theme" });
  };

  const undo = async () => {
    if (changed) {
      setForm(kept);
      return;
    }
    if (last.before) {
      if (!(await send(url, json("POST", { id: last.id, ...last.before })))) return;
      setForm(last.before);
      setKept(last.before);
    } else {
      await wear(last.look);
      if (!(await send(url, json("DELETE", { id: last.id })))) return;
      setId(NEW);
      setForm({ ...kept, wallpaper: kept.wallpaper.startsWith("file:") ? "none" : kept.wallpaper });
      setKept(null);
    }
    setLast(null);
  };

  const remove = async () => {
    if (!asked) {
      setAsked(true);
      return;
    }
    const other = themes.find((theme) => !theme.own)?.id;
    if (appearance.theme === id) await wear({ theme: other, wallpaper: "theme" });
    if (!(await send(url, json("DELETE", { id })))) return;
    setAsked(false);
    setLast(null);
    setId(NEW);
    setBase(other);
    setForm(null);
  };

  const weak = [
    ["ink", 4.5],
    ["muted", 4.5],
    ["accent", 3], // bars and buttons, not text
  ].filter(([name, least]) => contrast(values[name], values.panel) < least);

  return (
    <form onSubmit={save} className="sp-theme-form">
      <p className="sp-hint">{text("ownThemesHelp")}</p>
      {own.length > 0 && (
        <Card label={text("ownThemePick")}>
          <Pick
            label={text("ownThemePick")}
            value={id}
            options={[[NEW, text("ownThemeNew")], ...own.map((theme) => [theme.id, theme.name])]}
            disabled={busy}
            onChange={open}
          />
        </Card>
      )}
      <Card label={text("name")}>
        <input
          type="text"
          aria-label={text("name")}
          value={form.name}
          required
          maxLength={40}
          placeholder={text("ownThemeExample")}
          autoComplete="off"
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
      </Card>
      {!id && (
        <Card label={text("ownThemeFrom")} hint={text("ownThemeFromHint")}>
          <Pick
            label={text("ownThemeFrom")}
            value={base}
            options={themes.map((theme) => [theme.id, theme.name])}
            onChange={(next) => {
              setBase(next);
              begin(next);
            }}
          />
        </Card>
      )}
      <Card label={text("ownMode")} hint={text("ownModeHint")}>
        <Segments
          value={values.mode}
          options={["dark", "light"].map((name) => [name, text(`ownMode_${name}`)])}
          onChange={(next) => set({ mode: next })}
        />
      </Card>
      {ownColours.map((name) => (
        <Colour
          key={name}
          label={text(`own_${name}`)}
          hint={text(`own_${name}Hint`)}
          value={values[name]}
          onChange={(colour) => set({ [name]: colour })}
        />
      ))}
      {weak.length > 0 && (
        <p className="sp-alert" role="status">
          {text("ownWeak")} {weak.map(([name]) => text(`own_${name}`)).join(", ")}
        </p>
      )}
      {Object.entries(ownNumbers).map(([name, max]) => (
        <Card key={name} label={text(`own_${name}`)}>
          <Slider
            label={text(`own_${name}`)}
            max={max}
            value={values[name]}
            unit={units[name] ?? "%"}
            onChange={(value) => set({ [name]: value })}
          />
        </Card>
      ))}
      <Card label={text("wallpaper")}>
        <Pick
          label={text("wallpaper")}
          value={form.wallpaper}
          options={[
            ...builtin.map((name) => [`builtin:${name}`, text(name)]),
            ...(form.wallpaper.startsWith("file:") ? [[form.wallpaper, text("own")]] : []),
            ...(kept?.wallpaper.startsWith("file:") && kept.wallpaper !== form.wallpaper
              ? [[kept.wallpaper, text("own")]]
              : []),
            ...uploads
              .filter((name) => ![form.wallpaper, kept?.wallpaper].includes(`file:${name}`))
              .map((name) => [`upload:${name}`, text("own")]),
            ["none", text("none")],
          ]}
          onChange={(wallpaper) => setForm({ ...form, wallpaper })}
        />
      </Card>
      {(changed || last || id) && (
        <div className="sp-row sp-save">
          {(changed || !id) && (
            <button type="submit" className="sp-button sp-primary" disabled={busy}>
              {text(busy ? "saving" : "save")}
            </button>
          )}
          {(changed || last) && (
            <button type="button" className="sp-button" disabled={busy} onClick={undo}>
              {text("discard")}
            </button>
          )}
          {id && (
            <button
              type="button"
              className={`sp-button${asked ? " sp-confirm-delete" : ""}`}
              disabled={busy}
              onClick={remove}
            >
              {text(asked ? "confirmDelete" : "delete")}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
