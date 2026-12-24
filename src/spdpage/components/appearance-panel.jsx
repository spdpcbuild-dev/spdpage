import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MdClose, MdDelete, MdUpload } from "react-icons/md";

import { useAppearance } from "../context";
import useText from "../text";

const builtin = ["nebula", "planet", "eclipse", "dawn"];

function Choice({ label, value, options, onChange }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="sp-row">
        {options.map(([id, name]) => (
          <button key={id} type="button" className="sp-button" aria-pressed={value === id} onClick={() => onChange(id)}>
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Access() {
  const text = useText();
  const { access, enterPassword } = useAppearance();
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const field = useId();
  const create = access === "setup";

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const result = await enterPassword(password, create);
    setBusy(false);
    setPassword("");
    setError(result === "ok" ? null : result);
  };

  return (
    <form className="sp-access" onSubmit={submit}>
      <h3>{text(create ? "setupTitle" : "lockedTitle")}</h3>
      <p>{text(create ? "setupHelp" : "lockedHelp")}</p>
      <label htmlFor={field}>{text("password")}</label>
      <div className="sp-row">
        <input
          id={field}
          type="password"
          autoComplete={create ? "new-password" : "current-password"}
          minLength={create ? 8 : undefined}
          maxLength={200}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button type="submit" className="sp-button sp-primary" disabled={busy}>
          {text(create ? "setupButton" : "unlockButton")}
        </button>
      </div>
      {error && <p role="alert">{text(error)}</p>}
    </form>
  );
}

export default function AppearancePanel({ onClose }) {
  const text = useText();
  const {
    appearance,
    themes,
    uploads,
    configWallpaper,
    access,
    status,
    change,
    loadAccess,
    lock,
    upload,
    removeUpload,
  } = useAppearance();
  const panel = useRef(null);

  useEffect(() => {
    loadAccess();
    panel.current?.focus();
  }, [loadAccess]);

  const wallpapers = [
    ...builtin.map((name) => [`builtin:${name}`, text(name), `/spdpage/wallpapers/${name}-thumb.webp`]),
    ...(configWallpaper ? [["config", text("fromConfig"), configWallpaper]] : []),
    ...uploads.map((name) => [`upload:${name}`, text("own"), `/api/spdpage/wallpaper/${name}`]),
  ];
  const theme = themes.find((item) => item.id === appearance.theme);
  const shown =
    appearance.wallpaper === "theme" && theme?.wallpaper ? `builtin:${theme.wallpaper}` : appearance.wallpaper;

  return createPortal(
    <aside
      className="sp-panel"
      role="dialog"
      aria-label={text("appearance")}
      tabIndex={-1}
      ref={panel}
      onKeyDown={(event) => {
        event.stopPropagation(); // typing here must not open the quick search
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="sp-panel-head">
        <h2>{text("appearance")}</h2>
        <button type="button" className="sp-button sp-square" aria-label={text("close")} onClick={onClose}>
          <MdClose />
        </button>
      </div>
      <p className="sp-status" role="status">
        {status && text(status)}
      </p>
      {(access === "setup" || access === "locked") && <Access />}
      <Choice
        label={text("theme")}
        value={appearance.theme}
        options={[...themes.map((item) => [item.id, item.name]), ["classic", text("classic")]]}
        onChange={(id) => change({ theme: id, wallpaper: "theme" })}
      />
      {appearance.theme !== "classic" && (
        <>
          <fieldset>
            <legend>{text("wallpaper")}</legend>
            <div className="sp-walls">
              {wallpapers.map(([id, name, url]) => (
                <div key={id}>
                  <button type="button" aria-pressed={shown === id} onClick={() => change({ wallpaper: id })}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" loading="lazy" />
                    <span>{name}</span>
                  </button>
                  {id.startsWith("upload:") && access === "open" && (
                    <button
                      type="button"
                      className="sp-remove"
                      aria-label={text("remove")}
                      onClick={() => removeUpload(id.slice(7))}
                    >
                      <MdDelete />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="sp-row">
              {access === "open" && (
                <label className="sp-button sp-upload">
                  <MdUpload />
                  {text("upload")}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) upload(file);
                      event.target.value = "";
                    }}
                  />
                </label>
              )}
              <button
                type="button"
                className="sp-button"
                aria-pressed={appearance.wallpaper === "none"}
                onClick={() => change({ wallpaper: "none" })}
              >
                {text("none")}
              </button>
            </div>
          </fieldset>
          <label className="sp-slider">
            {text("blur")}
            <input
              type="range"
              min="0"
              max="40"
              value={appearance.blur}
              onChange={(event) => change({ blur: Number(event.target.value) })}
            />
          </label>
          <label className="sp-slider">
            {text("dim")}
            <input
              type="range"
              min="0"
              max="80"
              value={appearance.dim}
              onChange={(event) => change({ dim: Number(event.target.value) })}
            />
          </label>
          <Choice
            label={text("icons")}
            value={appearance.icons}
            options={["glass", "flat", "color"].map((id) => [id, text(id)])}
            onChange={(icons) => change({ icons })}
          />
          <Choice
            label={text("layout")}
            value={appearance.layout}
            options={["rows", "columns"].map((id) => [id, text(id)])}
            onChange={(layout) => change({ layout })}
          />
          <Choice
            label={text("bookmarks")}
            value={appearance.bookmarks}
            options={["menu", "sections"].map((id) => [id, text(id)])}
            onChange={(bookmarks) => change({ bookmarks })}
          />
        </>
      )}
      {access === "open" && (
        <button type="button" className="sp-button" onClick={lock}>
          {text("lockButton")}
        </button>
      )}
    </aside>,
    document.body,
  );
}
