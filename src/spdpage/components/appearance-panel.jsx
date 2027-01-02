import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  MdArrowBack,
  MdAutorenew,
  MdBackup,
  MdBookmarkAdd,
  MdChevronRight,
  MdClose,
  MdDashboard,
  MdDelete,
  MdDescription,
  MdHealthAndSafety,
  MdHome,
  MdInfoOutline,
  MdLanguage,
  MdNotifications,
  MdNotificationsActive,
  MdOutlineViewSidebar,
  MdPalette,
  MdPhoneIphone,
  MdRocketLaunch,
  MdSave,
  MdSystemUpdateAlt,
  MdTune,
  MdUpload,
} from "react-icons/md";
import useSWR from "swr";

import useBack from "../back";
import { useAppearance } from "../context";
import { lookKeys, lookOf, scales, uptimeLimits } from "../defaults";
import { useEditor } from "../editor-context";
import { languageOptions } from "../forms";
import useText from "../text";

import AboutView from "./about-view";
import Access, { PasswordChange } from "./access";
import AlertsView from "./alerts-view";
import AttentionSettings from "./attention-settings";
import BackupView from "./backup-view";
import { Card, differs, NumberField, Pick, Segments, Slider } from "./cards";
import DiagnosticsView from "./diagnostics-view";
import DiscoveryView, { discoveryPendingKey, DiscoveryProposals, readPendingCount } from "./discovery-view";
import { FamilyForm, FamilyList } from "./family-form";
import { Choice, Field, Select } from "./fields";
import FilesView from "./files-view";
import GeneralForm from "./general-form";
import useMovePanel from "./move-panel";
import NotificationsView from "./notifications-view";
import PhoneView from "./phone-view";
import SearchForm from "./search-form";
import StartView from "./start-view";
import ThemeForm from "./theme-form";
import UpdatesView from "./updates-view";

const WIDE = "(min-width: 761px)";
const isWide = () => window.matchMedia(WIDE).matches;
const watchWidth = (onChange) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const builtin = ["nebula", "planet", "aurora", "eclipse", "dawn", "sahara"];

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

const withWall = ["theme", "wallpaper"];
const themeLook = (id) => ({ theme: id, wallpaper: "theme" });

// The present look kept under a name. A click brings it back at once, for all devices. When the look has changed since
// then, the chosen style can be overwritten with it.
function Styles({ thumbOf }) {
  const text = useText();
  const { appearance, access, change, saveOnly } = useAppearance();
  const [name, setName] = useState(null);
  const { styles } = appearance;
  const now = JSON.stringify(lookOf(appearance));
  const chosen = styles.find((style) => style.name === appearance.style);
  const keep = (next, style = appearance.style) => {
    change({ styles: next, style });
    saveOnly(["styles", "style"]);
  };
  // The same name again replaces the style. What was only a preview is saved with it.
  const put = (title) => {
    const style = { name: title, ...lookOf(appearance) };
    const known = styles.some((other) => other.name === title);
    change({
      styles: known ? styles.map((other) => (other.name === title ? style : other)) : [...styles, style],
      style: title,
    });
    saveOnly(["styles", "style", ...lookKeys]);
  };
  if (!styles.length && access !== "open") return null;
  return (
    <Card label={text("styles")} sets={["styles"]} hint={text("stylesHint")} wide>
      {styles.length > 0 && (
        <div className="sp-walls">
          {styles.map((style) => (
            <div key={style.name}>
              <button
                type="button"
                aria-pressed={JSON.stringify(lookOf(style)) === now}
                onClick={() => {
                  change({ ...lookOf(style), style: style.name });
                  saveOnly([...lookKeys, "style"]);
                }}
              >
                {thumbOf(style)}
                <span>{style.name}</span>
              </button>
              {access === "open" && (
                <button
                  type="button"
                  className="sp-remove"
                  aria-label={`${text("styleRemove")}: ${style.name}`}
                  onClick={() =>
                    keep(
                      styles.filter((other) => other !== style),
                      style === chosen ? "" : appearance.style,
                    )
                  }
                >
                  <MdDelete />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {access === "open" && name === null && (
        <div className="sp-style-buttons">
          {chosen && JSON.stringify(lookOf(chosen)) !== now && (
            <button type="button" className="sp-button sp-primary" onClick={() => put(chosen.name)}>
              <MdSave aria-hidden="true" />
              {text("styleOverwrite")}: {chosen.name}
            </button>
          )}
          <button type="button" className="sp-button" onClick={() => setName("")}>
            <MdBookmarkAdd aria-hidden="true" />
            {text("styleSave")}
          </button>
        </div>
      )}
      {access === "open" && name !== null && (
        <form
          className="sp-style-form"
          onSubmit={(event) => {
            event.preventDefault();
            put(name.trim());
            setName(null);
          }}
        >
          <Field label={text("styleName")} value={name} required maxLength={40} onChange={setName} />
          <div className="sp-row">
            <button type="button" className="sp-button" onClick={() => setName(null)}>
              {text("cancel")}
            </button>
            <button type="submit" className="sp-button sp-primary" disabled={!name.trim()}>
              {text("save")}
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}

function Language({ access }) {
  const text = useText();
  const { data, setLanguage, undo, busy, error } = useEditor();
  const [picked, setPicked] = useState(null);
  const [mine, setMine] = useState(null); // the change made here, as long as it is the last one
  const options = languageOptions(text("partly"));
  const current = options.find(([id]) => id === text.language) ?? options.find(([id]) => text.language.startsWith(id));
  const kept = current?.[0] ?? "en";
  const changed = picked !== null && picked !== kept;
  const form = {
    changed,
    busy,
    undoable: changed || (mine !== null && data?.lastChange === mine),
    save: async () => {
      const result = await setLanguage(picked);
      if (!result) return;
      setPicked(null);
      setMine(result.lastChange);
    },
    undo: async () => {
      if (changed) return setPicked(null);
      return (await undo()) && setMine(null);
    },
  };
  const label = text.language.startsWith("en") ? text("language") : `${text("language")} / Language`;
  return (
    <>
      <Card label={label} hint={access !== "open" ? text("languageLocked") : undefined} form={form}>
        <Pick
          label={label}
          value={picked ?? kept}
          options={options}
          disabled={access !== "open" || busy}
          onChange={setPicked}
        />
      </Card>
      {error && <p role="alert">{text(error.key)}</p>}
    </>
  );
}

// One shared chart policy, independent of the host inventory or selected widget.
function GlobalChartSettings() {
  const text = useText();
  const { appearance, change } = useAppearance();
  return (
    <Card label={text("globalChartView")} sets={["hostCharts", "hostsEvery"]} wide>
      <Choice
        label={text("chartView")}
        value={appearance.hostCharts}
        options={[
          ["day", text("lastDay")],
          ["live", text("chartLive")],
        ]}
        onChange={(hostCharts) => change({ hostCharts })}
      />
      <Select
        label={text("hostsEvery")}
        value={String(appearance.hostsEvery)}
        options={[
          ["0", text("everyUsual")],
          ...Array.from({ length: 10 }, (_, index) => [String(index + 1), `${text("everyWord")} ${index + 1} s`]),
        ]}
        onChange={(value) => change({ hostsEvery: Number(value) })}
      />
      <p className="sp-hint">{text("hostsEveryHint")}</p>
    </Card>
  );
}

// These edit the configuration, so they wait for the password and for the files to be read.
const configPages = {
  general: GeneralForm,
  families: FamilyList,
  family: FamilyForm,
  alerts: AlertsView,
  notifications: NotificationsView,
  discovery: DiscoveryView,
  discoveryProposals: DiscoveryProposals,
  files: FilesView,
  backup: BackupView,
  search: SearchForm,
  theme: ThemeForm,
  start: StartView,
};
const parents = { search: "layout", theme: "look", family: "families" }; // pages opened from another one, not from the list
const settingsGroups = [
  [
    "settingsAppearanceGroup",
    [
      ["general", MdTune],
      ["look", MdPalette],
      ["layout", MdDashboard],
      ["access", MdLanguage],
      ["phone", MdPhoneIphone],
      ["families", MdHome],
    ],
  ],
  [
    "settingsAutomationGroup",
    [
      ["discovery", MdAutorenew],
      ["discoveryProposals", MdBookmarkAdd],
      ["notifications", MdNotifications],
      ["alerts", MdNotificationsActive],
      ["updates", MdSystemUpdateAlt],
    ],
  ],
  [
    "settingsAdminGroup",
    [
      ["files", MdDescription],
      ["start", MdRocketLaunch],
      ["backup", MdBackup],
      ["diagnostics", MdHealthAndSafety],
    ],
  ],
  ["settingsInfoGroup", [["about", MdInfoOutline]]],
];

const titles = {
  alerts: "notificationSettings",
  notifications: "alerts",
  discoveryProposals: "discoveryProposals",
  search: "searchSettings",
  theme: "ownThemes",
  start: "start",
  updates: "updates",
  families: "familyPages",
  family: "addFamily",
};
const titleOf = (id) => titles[id] ?? (configPages[id] ? id : `page_${id}`);

export default function AppearancePanel({ first = null, onClose }) {
  const text = useText();
  const { load, data, error, go } = useEditor();
  const {
    appearance,
    themes,
    uploads,
    configWallpaper,
    access,
    status,
    dirty,
    saved,
    change,
    save,
    forgetStatus,
    discard,
    loadAccess,
    lock,
    upload,
    removeUpload,
  } = useAppearance();
  const panel = useRef(null);
  const place = useMovePanel(panel, true, "spdpage-settings-side");
  const [family, setFamily] = useState(null);
  // A theme brings its wallpaper, so both are saved and taken back together.
  const newTheme = differs(appearance, saved, "theme");
  const several = Object.keys(appearance).filter(
    (name) => differs(appearance, saved, name) && !(newTheme && name === "wallpaper"),
  ).length;
  const wide = useSyncExternalStore(watchWidth, isWide, () => true);
  const [chosen, setPage] = useState(first);
  // A phone starts with the list of pages, a wide screen with the first page beside it.
  const page = chosen ?? (wide ? "general" : null);
  const ConfigPage = configPages[page];
  const heading = (page === "family" && family?.name) || (page && text(titleOf(page)));
  const {
    data: pendingCount,
    error: pendingError,
    mutate: mutatePending,
  } = useSWR(access === "open" ? discoveryPendingKey : null, readPendingCount, {
    refreshInterval: 30_000,
    shouldRetryOnError: false,
  });
  const updatePending = useCallback(
    (count) => {
      void mutatePending(count, { revalidate: false });
    },
    [mutatePending],
  );
  const waiting = access === "open" && !pendingError && pendingCount > 0 ? pendingCount : 0;
  const reads = Boolean(ConfigPage) && access === "open";
  useEffect(() => {
    if (reads) load();
  }, [reads, load]);
  const classic = appearance.theme === "classic";
  const show = (id, entry = null) => {
    setFamily(entry);
    panel.current?.scrollTo?.(0, 0);
    panel.current?.querySelector(".sp-panel-scroll")?.scrollTo?.(0, 0);
    forgetStatus();
    go({ page: "home" }); // takes away an error of the page before
    setPage(id);
  };

  // On a phone the list of pages is a level of its own; beside it on a wide screen only the pages inside a page are.
  const above = parents[page] ?? null;
  const levels = (above ? 1 : 0) + (!wide && page ? 1 : 0);
  useBack(1 + levels, () => (levels > 0 ? show(above) : onClose()));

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
  const styleWalls = appearance.styles.map((style) => style.wallpaper); // removed together with the style
  const thumbOf = (style) => {
    const own = themes.find((item) => item.id === style.theme);
    const id = style.wallpaper === "theme" && own?.wallpaper ? `builtin:${own.wallpaper}` : style.wallpaper;
    // A theme of one's own keeps its picture beside its file.
    const file = style.wallpaper === "theme" && own?.wallpaper?.includes(".") && `${own.base}/${own.wallpaper}`;
    const url = file || wallpapers.find(([known]) => known === id)?.[2];
    // eslint-disable-next-line @next/next/no-img-element
    return url ? <img src={url} alt="" loading="lazy" /> : <i className="sp-no-wall" aria-hidden="true" />;
  };
  const theme = themes.find((item) => item.id === appearance.theme);
  const shown =
    appearance.wallpaper === "theme" && theme?.wallpaper ? `builtin:${theme.wallpaper}` : appearance.wallpaper;

  const lookPage = (
    <>
      <Styles thumbOf={thumbOf} />
      <Card label={text("theme")} sets={newTheme ? withWall : ["theme"]} undoes={withWall} hint={text("themeHint")}>
        <Segments
          value={appearance.theme}
          options={[...themes.map((item) => [item.id, item.name]), ["classic", text("classic")]]}
          onChange={(id) => id !== appearance.theme && change(id === "classic" ? { theme: id } : themeLook(id))}
        />
      </Card>
      <button type="button" className="sp-card sp-card-link" onClick={() => show("theme")}>
        <span>
          <b>{text("ownThemes")}</b>
          <small>{text("ownThemesHint")}</small>
        </span>
        <MdChevronRight aria-hidden="true" />
      </button>
      {!classic && (
        <>
          <Card label={text("wallpaper")} sets={newTheme ? [] : ["wallpaper"]} wide>
            <div className="sp-walls">
              {wallpapers.map(([id, name, url]) => (
                <div key={id}>
                  <button type="button" aria-pressed={shown === id} onClick={() => change({ wallpaper: id })}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" loading="lazy" />
                    <span>{name}</span>
                  </button>
                  {id.startsWith("upload:") && access === "open" && !styleWalls.includes(id) && (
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
          <Card label={text("blur")} sets={["blur"]} hint={text("blurHint")}>
            <Slider
              label={text("blur")}
              max="40"
              value={appearance.blur}
              unit=" px"
              onChange={(blur) => change({ blur })}
            />
          </Card>
          <Card label={text("dim")} sets={["dim"]} hint={text("dimHint")}>
            <Slider label={text("dim")} max="80" value={appearance.dim} unit="%" onChange={(dim) => change({ dim })} />
          </Card>
          <Card label={text("icons")} sets={["icons"]} hint={text("iconsHint")}>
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
      <Card label={text("scale")} sets={["scale"]} hint={text("scaleHint")}>
        <Pick
          label={text("scale")}
          value={String(appearance.scale)}
          options={scales.map((value) => [String(value), `${value}%${value === 100 ? ` (${text("usual")})` : ""}`])}
          onChange={(value) => change({ scale: Number(value) })}
        />
      </Card>
      <Card label={text("layout")} sets={["layout"]} hint={text("layoutHint")}>
        <Segments
          value={appearance.layout}
          options={["rows", "columns"].map((id) => [id, text(id)])}
          onChange={(layout) => change({ layout })}
        />
      </Card>
      {appearance.layout === "rows" && (
        <Card label={text("tiles")} sets={["tiles"]} hint={text("tilesHint")}>
          <Segments
            value={appearance.tiles}
            options={["fill", "even"].map((id) => [id, text(`tiles_${id}`)])}
            onChange={(tiles) => change({ tiles })}
          />
        </Card>
      )}
      <Card label={text("preview")} sets={["preview"]} hint={text("previewHint")}>
        <Segments
          value={appearance.preview}
          options={["off", "click", "hover"].map((id) => [id, text(`preview_${id}`)])}
          onChange={(preview) => change({ preview })}
        />
      </Card>
      <Card label={text("availability")} sets={["uptime"]} hint={text("availabilityHint")}>
        <Segments
          value={appearance.uptime}
          options={["show", "hide"].map((id) => [id, text(`attention_${id}`)])}
          onChange={(uptime) => change({ uptime })}
        />
      </Card>
      {appearance.uptime === "show" && (
        <Card label={text("availabilityChecks")} sets={Object.keys(uptimeLimits)} hint={text("availabilityChecksHint")}>
          <div className="sp-numbers">
            {Object.entries(uptimeLimits).map(([name, [min, max]]) => (
              <NumberField
                key={name}
                label={text(name)}
                value={appearance[name]}
                min={min}
                max={max}
                unit={name === "uptimeRetries" ? "" : "s"}
                onChange={(value) => change({ [name]: value })}
              />
            ))}
          </div>
        </Card>
      )}
      <Card label={text("status")} sets={["status"]} hint={text("statusHint")}>
        <Segments
          value={appearance.status}
          options={["hide", "dot", "time"].map((id) => [id, text(`status_${id}`)])}
          onChange={(status) => change({ status })}
        />
      </Card>
      <Card label={text("apiState")} sets={["apiState"]} hint={text("apiStateHint")}>
        <Segments
          value={appearance.apiState}
          options={["problems", "always", "never"].map((id) => [id, text(`apiState_${id}`)])}
          onChange={(apiState) => change({ apiState })}
        />
      </Card>
      <Card label={text("searchTop")} sets={["searchPlace"]} hint={text("searchHintPlace")}>
        <Segments
          value={appearance.searchPlace}
          options={["row", "name", "off"].map((id) => [id, text(`place_${id}`)])}
          onChange={(searchPlace) => change({ searchPlace })}
        />
      </Card>
      {appearance.searchPlace !== "off" && (
        <Card label={text("searchSize")} sets={["searchSize"]} hint={text("searchSizeHint")}>
          <Segments
            value={appearance.searchSize}
            options={["icon", "short", "large", "fill"].map((id) => [id, text(`search_${id}`)])}
            onChange={(searchSize) => change({ searchSize })}
          />
        </Card>
      )}
      <button type="button" className="sp-card sp-card-link" onClick={() => show("search")}>
        <span>
          <b>{text("searchSettings")}</b>
          <small>{text("searchSettingsHint")}</small>
        </span>
        <MdChevronRight aria-hidden="true" />
      </button>
      <Card label={text("hosts")} sets={["hosts"]} hint={text("hostsHint")}>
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
      <Card label={text("clock")} sets={["clock"]} hint={text("clockHint")}>
        <Segments
          value={appearance.clock}
          options={["auto", "24", "12"].map((id) => [id, text(`clock_${id}`)])}
          onChange={(clock) => change({ clock })}
        />
      </Card>
      {access === "open" && (
        <Card label={text("editAccess")} hint={text("editAccessHint")}>
          <button
            type="button"
            className="sp-button"
            onClick={() => {
              lock();
            }}
          >
            {text("lockButton")}
          </button>
          <PasswordChange />
        </Card>
      )}
    </>
  );

  const content = {
    look: lookPage,
    layout: layoutPage,
    access: accessPage,
    phone: <PhoneView />,
    updates: <UpdatesView />,
    diagnostics: access === "open" && <DiagnosticsView />,
    about: <AboutView />,
  };

  return createPortal(
    <aside
      className="sp-panel sp-settings"
      data-page={page}
      {...place.look}
      role="dialog"
      aria-label={text("settings")}
      tabIndex={-1}
      ref={panel}
      onKeyDown={(event) => {
        event.stopPropagation(); // typing here must not open the quick search
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="sp-panel-scroll">
        <div className="sp-panel-head sp-grip" title={text("movePanel")} onPointerDown={place.onPointerDown}>
          {!wide && page && (
            <button
              type="button"
              className="sp-button sp-square"
              aria-label={text("back")}
              onClick={() => show(parents[page] ?? null)}
            >
              <MdArrowBack />
            </button>
          )}
          <h2>{!wide && page ? heading : text("settings")}</h2>
          {wide && place.floating && (
            <button type="button" className="sp-button sp-square" aria-label={text("dockPanel")} onClick={place.dock}>
              <MdOutlineViewSidebar />
            </button>
          )}
          <button type="button" className="sp-button sp-square" aria-label={text("close")} onClick={onClose}>
            <MdClose />
          </button>
        </div>
        <div className="sp-settings-body">
          {(wide || !page) && (
            <nav aria-label={text("settings")}>
              {settingsGroups.map(([group, entries]) => (
                <section key={group} className="sp-settings-nav-group" aria-label={text(group)}>
                  <h3>{text(group)}</h3>
                  {entries.map(([id, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      aria-current={(parents[page] ?? page) === id ? "page" : undefined}
                      aria-label={
                        id === "discoveryProposals" && waiting > 0 ? `${text(titleOf(id))}: ${waiting}` : undefined
                      }
                      disabled={id === "discoveryProposals" && access !== "open"}
                      onClick={() => show(id)}
                    >
                      <Icon aria-hidden="true" />
                      <span className="sp-settings-nav-label">{text(titleOf(id))}</span>
                      {id === "discoveryProposals" && waiting > 0 && (
                        <span className="sp-discovery-count sp-discovery-nav-count" title={text("discoveryProposals")}>
                          {waiting}
                        </span>
                      )}
                      {!wide && <MdChevronRight aria-hidden="true" />}
                    </button>
                  ))}
                </section>
              ))}
            </nav>
          )}
          {(page || access === "setup" || access === "locked") && (
            <div className="sp-settings-page">
              {(access === "setup" || access === "locked") && <Access />}
              {wide && (
                <h3>
                  {parents[page] && (
                    <button
                      type="button"
                      className="sp-button sp-square"
                      aria-label={text("back")}
                      onClick={() => show(parents[page])}
                    >
                      <MdArrowBack />
                    </button>
                  )}
                  {heading}
                </h3>
              )}
              {ConfigPage && error && (
                <p role="alert" className="sp-alert">
                  {text(error.key)} {error.code === "yaml" && error.detail}
                </p>
              )}
              {page === "alerts" && access === "open" && <AttentionSettings />}
              {ConfigPage && access === "open" && data && (
                <ConfigPage
                  key={page}
                  {...(page === "family" || page === "families"
                    ? { entry: family, onFamily: (entry) => show("family", entry), onBack: () => show("families") }
                    : page === "discovery" || page === "discoveryProposals"
                      ? { onPending: updatePending }
                      : {})}
                />
              )}
              {page === "general" && access === "open" && <GlobalChartSettings />}
              {page && content[page]}
            </div>
          )}
        </div>
        <div className="sp-actions" hidden={several < 2 && !status}>
          <p className="sp-status" role="status">
            {status ? text(status) : text("unsaved")}
          </p>
          <div className="sp-row" hidden={several < 2}>
            <button
              type="button"
              className="sp-button sp-primary"
              disabled={!dirty || status === "saving"}
              onClick={save}
            >
              {text("saveAll")}
            </button>
            <button type="button" className="sp-button" disabled={!dirty || status === "saving"} onClick={discard}>
              {text("discardAll")}
            </button>
          </div>
        </div>
      </div>
      {place.floating &&
        ["l", "r", "b", "lb", "rb"].map((edge) => (
          <i
            key={edge}
            className="sp-stretch"
            data-edge={edge}
            title={text("stretch")}
            aria-hidden="true"
            onPointerDown={place.resize(edge)}
          />
        ))}
    </aside>,
    document.body,
  );
}
