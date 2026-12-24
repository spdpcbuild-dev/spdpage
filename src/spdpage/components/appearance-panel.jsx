import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { MdClose, MdDelete, MdUpload } from "react-icons/md";

import { useAppearance } from "../context";
import useText from "../text";

import Access from "./access";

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

export default function AppearancePanel({ onClose }) {
  const text = useText();
  const {
    appearance,
    themes,
    uploads,
    configWallpaper,
    access,
    status,
    dirty,
    change,
    save,
    discard,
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

  // Leaving without saving puts the previous look back.
  useEffect(() => discard, [discard]);

  // Saving needs the password first: bring its form into view.
  useEffect(() => {
    if (status !== "needPassword") return;
    const field = panel.current?.querySelector(".sp-access input");
    field?.scrollIntoView({ block: "center" });
    field?.focus({ preventScroll: true });
  }, [status, access]);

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
          <Choice
            label={text("hosts")}
            value={appearance.hosts}
            options={[
              ["panel", text("panel")],
              ["classic", text("classic")],
            ]}
            onChange={(hosts) => change({ hosts })}
          />
        </>
      )}
      {access === "open" && (
        <button type="button" className="sp-button" onClick={lock}>
          {text("lockButton")}
        </button>
      )}
      <p className="sp-about">
        {text("aboutText")}{" "}
        <a href="https://github.com/spdpcbuild-dev/spdpage" target="_blank" rel="noreferrer">
          SPDpage
        </a>
        {" · "}
        <a href="https://github.com/gethomepage/homepage" target="_blank" rel="noreferrer">
          Homepage
        </a>
        {" · "}
        <a href="https://www.gnu.org/licenses/gpl-3.0.html" target="_blank" rel="noreferrer">
          GPL-3.0
        </a>
      </p>
      <div className="sp-actions">
        <p className="sp-status" role="status">
          {status ? text(status) : dirty && text("unsaved")}
        </p>
        <div className="sp-row">
          <button
            type="button"
            className="sp-button sp-primary"
            disabled={!dirty || status === "saving"}
            onClick={save}
          >
            {text("saveSettings")}
          </button>
          <button type="button" className="sp-button" disabled={!dirty || status === "saving"} onClick={discard}>
            {text("discard")}
          </button>
        </div>
      </div>
    </aside>,
    document.body,
  );
}
