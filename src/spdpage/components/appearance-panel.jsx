import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  MdArrowBack,
  MdChevronRight,
  MdClose,
  MdDashboard,
  MdDelete,
  MdInfoOutline,
  MdLanguage,
  MdPalette,
  MdUpload,
} from "react-icons/md";

import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import { languageOptions } from "../forms";
import useText from "../text";

import AboutView from "./about-view";
import Access from "./access";
import { Field } from "./fields";

const WIDE = "(min-width: 761px)";
const isWide = () => window.matchMedia(WIDE).matches;
const watchWidth = (onChange) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const builtin = ["nebula", "planet", "eclipse", "dawn"];

function WallpaperLink({ upload }) {
  const text = useText();
  const [url, setUrl] = useState("");
  return (
    <form
      className="sp-link-form"
      onSubmit={async (event) => {
        event.preventDefault();
        await upload(url.trim());
        setUrl("");
      }}
    >
      <Field
        label={text("wallpaperLink")}
        help={text("wallpaperHelp")}
        value={url}
        type="url"
        required
        placeholder="https://"
        onChange={setUrl}
      />
      <button type="submit" className="sp-button sp-wall-fetch">
        {text("wallpaperGet")}
      </button>
    </form>
  );
}

// One setting: what it is on the left, the control on the right.
function Card({ label, hint, wide, children }) {
  return (
    <div className="sp-card" data-wide={wide} role="group" aria-label={label}>
      <div>
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </div>
      <div className="sp-control">{children}</div>
    </div>
  );
}

function Segments({ value, options, onChange }) {
  return (
    <div className="sp-segments">
      {options.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

function Pick({ label, value, options, disabled, onChange }) {
  return (
    <select aria-label={label} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
      {options.map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  );
}

function Slider({ label, max, value, unit, onChange }) {
  return (
    <>
      <input
        type="range"
        aria-label={label}
        min="0"
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <output>
        {value}
        {unit}
      </output>
    </>
  );
}

function Language({ access }) {
  const text = useText();
  const { setLanguage, busy, error } = useEditor();
  const options = languageOptions(text("partly"));
  const current = options.find(([id]) => id === text.language) ?? options.find(([id]) => text.language.startsWith(id));
  const label = text.language.startsWith("en") ? text("language") : `${text("language")} / Language`;
  return (
    <>
      <Card label={label} hint={access !== "open" ? text("languageLocked") : undefined}>
        <Pick
          label={label}
          value={current?.[0] ?? "en"}
          options={options}
          disabled={access !== "open" || busy}
          onChange={setLanguage}
        />
      </Card>
      {error && <p role="alert">{text(error.key)}</p>}
    </>
  );
}

const pages = [
  ["look", MdPalette],
  ["layout", MdDashboard],
  ["access", MdLanguage],
  ["about", MdInfoOutline],
];

export default function AppearancePanel({ first = null, onClose }) {
  const text = useText();
  const { start } = useEditor();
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
  const wide = useSyncExternalStore(watchWidth, isWide, () => true);
  const [chosen, setPage] = useState(first);
  // A phone starts with the list of pages, a wide screen with the first page beside it.
  const page = chosen ?? (wide ? "look" : null);
  const classic = appearance.theme === "classic";

  useEffect(() => {
    loadAccess();
    panel.current?.focus();
  }, [loadAccess]);

  // Escape also works after a pressed button was switched off and the focus went back to the page.
  useEffect(() => {
    const escape = (event) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [onClose]);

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

  const lookPage = (
    <>
      <Card label={text("theme")} hint={text("themeHint")}>
        <Segments
          value={appearance.theme}
          options={[...themes.map((item) => [item.id, item.name]), ["classic", text("classic")]]}
          onChange={(id) => change({ theme: id })}
        />
      </Card>
      {!classic && (
        <>
          <Card label={text("wallpaper")} wide>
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
            <div className="sp-wall-buttons">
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
                aria-pressed={appearance.wallpaper === "theme"}
                onClick={() => change({ wallpaper: "theme" })}
              >
                {text("wallpaperTheme")}
              </button>
              <button
                type="button"
                className="sp-button"
                aria-pressed={appearance.wallpaper === "none"}
                onClick={() => change({ wallpaper: "none" })}
              >
                {text("none")}
              </button>
            </div>
            {access === "open" && <WallpaperLink upload={upload} />}
          </Card>
          <Card label={text("blur")} hint={text("blurHint")}>
            <Slider
              label={text("blur")}
              max="40"
              value={appearance.blur}
              unit=" px"
              onChange={(blur) => change({ blur })}
            />
          </Card>
          <Card label={text("dim")} hint={text("dimHint")}>
            <Slider label={text("dim")} max="80" value={appearance.dim} unit="%" onChange={(dim) => change({ dim })} />
          </Card>
          <Card label={text("icons")} hint={text("iconsHint")}>
            <Pick
              label={text("icons")}
              value={appearance.icons}
              options={["color", "tile", "glass", "flat", "tint"].map((id) => [id, text(id)])}
              onChange={(icons) => change({ icons })}
            />
          </Card>
        </>
      )}
    </>
  );

  const layoutPage = classic ? (
    <p className="sp-hint">{text("classicHint")}</p>
  ) : (
    <>
      <Card label={text("layout")} hint={text("layoutHint")}>
        <Segments
          value={appearance.layout}
          options={["rows", "columns"].map((id) => [id, text(id)])}
          onChange={(layout) => change({ layout })}
        />
      </Card>
      <Card label={text("tiles")} hint={text("tilesHint")}>
        <Segments
          value={appearance.tiles}
          options={["fill", "even"].map((id) => [id, text(`tiles_${id}`)])}
          onChange={(tiles) => change({ tiles })}
        />
      </Card>
      <Card label={text("status")} hint={text("statusHint")}>
        <Segments
          value={appearance.status}
          options={["hide", "dot", "time"].map((id) => [id, text(`status_${id}`)])}
          onChange={(status) => change({ status })}
        />
      </Card>
      <Card label={text("searchTop")} hint={text("searchHintPlace")}>
        <Segments
          value={appearance.searchPlace}
          options={["row", "name", "off"].map((id) => [id, text(`place_${id}`)])}
          onChange={(searchPlace) => change({ searchPlace })}
        />
      </Card>
      {appearance.searchPlace !== "off" && (
        <Card label={text("searchSize")} hint={text("searchSizeHint")}>
          <Segments
            value={appearance.searchSize}
            options={["icon", "short", "large", "fill"].map((id) => [id, text(`search_${id}`)])}
            onChange={(searchSize) => change({ searchSize })}
          />
        </Card>
      )}
      <button
        type="button"
        className="sp-card sp-card-link"
        onClick={() => start({ page: appearance.searchPlace === "row" ? "widgets" : "search" })}
      >
        <span>
          <b>{text(appearance.searchPlace === "row" ? "headerWidgets" : "searchSettings")}</b>
          <small>{text(appearance.searchPlace === "row" ? "headerWidgetsHint" : "searchSettingsHint")}</small>
        </span>
        <MdChevronRight aria-hidden="true" />
      </button>
      <Card label={text("hosts")} hint={text("hostsHint")}>
        <Segments
          value={appearance.hosts}
          options={[
            ["panel", text("panel")],
            ["classic", text("classic")],
          ]}
          onChange={(hosts) => change({ hosts })}
        />
      </Card>
    </>
  );

  const accessPage = (
    <>
      <Language access={access} />
      {access === "open" && (
        <Card label={text("editAccess")} hint={text("editAccessHint")}>
          <button type="button" className="sp-button" onClick={lock}>
            {text("lockButton")}
          </button>
        </Card>
      )}
    </>
  );

  const content = { look: lookPage, layout: layoutPage, access: accessPage, about: <AboutView /> };

  return createPortal(
    <aside
      className="sp-panel sp-settings"
      role="dialog"
      aria-label={text("settings")}
      tabIndex={-1}
      ref={panel}
      onKeyDown={(event) => {
        event.stopPropagation(); // typing here must not open the quick search
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="sp-panel-head">
        {!wide && page && (
          <button type="button" className="sp-button sp-square" aria-label={text("back")} onClick={() => setPage(null)}>
            <MdArrowBack />
          </button>
        )}
        <h2>{text(!wide && page ? `page_${page}` : "settings")}</h2>
        <button type="button" className="sp-button sp-square" aria-label={text("close")} onClick={onClose}>
          <MdClose />
        </button>
      </div>
      <div className="sp-settings-body">
        {(wide || !page) && (
          <nav aria-label={text("settings")}>
            {pages.map(([id, Icon]) => (
              <button
                key={id}
                type="button"
                aria-current={page === id ? "page" : undefined}
                onClick={() => setPage(id)}
              >
                <Icon aria-hidden="true" />
                {text(`page_${id}`)}
                {!wide && <MdChevronRight aria-hidden="true" />}
              </button>
            ))}
          </nav>
        )}
        {(page || access === "setup" || access === "locked") && (
          <div className="sp-settings-page">
            {(access === "setup" || access === "locked") && <Access />}
            {wide && <h3>{text(`page_${page}`)}</h3>}
            {page && content[page]}
          </div>
        )}
      </div>
      <div className="sp-actions" hidden={!dirty && !status}>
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
