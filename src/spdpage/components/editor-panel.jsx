import ResolvedIcon from "components/resolvedicon";
import { useTranslation } from "next-i18next/pages";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  MdAdd,
  MdArrowBack,
  MdArrowDownward,
  MdArrowForward,
  MdArrowUpward,
  MdChevronRight,
  MdClose,
  MdEdit,
  MdOutlineViewSidebar,
  MdUndo,
} from "react-icons/md";

import useBack from "../back";
import { copyAddress, privateAddress } from "../bookmark-address";
import { request, useAppearance } from "../context";
import { displayOrder, useEditor } from "../editor-context";
import { depthOf, upFrom } from "../editor-levels";
import { countOf, isOff, MOST, speedtestCount } from "../extended/amounts";
import { backupCount, backupEnabled, backupLabel, backupOptions, backupTypes } from "../extended/backup-settings";
import { hasCount, hasExtended, hasLists, hasPhotos, isExtended, plexCounts } from "../extended/kinds";
import {
  knowledgeChange,
  knowledgeFields,
  knowledgeLabel,
  knowledgeSelected,
  knowledgeTypes,
} from "../extended/knowledge-settings";
import { kumaEnabled, kumaHistoryCount, kumaOptions, kumaSwitches } from "../extended/kuma-settings";
import { mediaExtraOptions, selectedMediaDetails } from "../extended/media-extra-settings";
import {
  hasMetricHistory,
  metricOptions,
  metricPrivacyHint,
  metricRequiresOptIn,
  selectedMetrics,
  selectMetric,
} from "../extended/metric-history";
import { metricLabel } from "../extended/metric-view";
import { netdataText } from "../extended/netdata";
import NetdataEditor from "../extended/netdata-editor";
import { trafficUnit, trafficUnits } from "../extended/netdata-units";
import { networkCount, networkEnabled, networkOptions, networkSections } from "../extended/network-settings";
import OpsEditor from "../extended/ops-editor";
import { opsOptions, opsTypes } from "../extended/ops-settings";
import { chartIds, peanutChartCopy, peanutChartSelection, selectedPeanutCharts } from "../extended/peanut-charts";
import {
  peanutCopy,
  peanutFieldById,
  peanutFieldSelection,
  peanutGroups,
  peanutLabel,
  selectedPeanutFields,
} from "../extended/peanut-fields";
import { hasQuoteDetails, quoteChange, quoteFields, quoteLabel, quoteSelected } from "../extended/quote-settings";
import ServerEditor from "../extended/server-editor";
import { serverFields, serverOptions } from "../extended/server-fields";
import { headerForms, optionName, say } from "../forms";
import { gameIcons } from "../game-icons";
import { applications } from "../glyphs";
import { sideOf, sides } from "../header-sides";
import { hasIcon, iconNames, iconUrl, packName, readable } from "../icon-names";
import { guideFor, integrations } from "../integrations";
import { menuGroups, renamedInMenu } from "../menu-order";
import { sectionIcons, suggestIcons } from "../section-icons";
import useText from "../text";
import { widgetChoiceLabel, widgetFieldLabel, widgetHelpText, widgetOptionLabel } from "../widget-localization";
import widgetOptions from "../widget-options.json";
import { fieldsOf, shownOf } from "../widget-shown";
import { canonicalWidgetType } from "../widget-type";

import Access from "./access";
import { BooleanField, Choice, Field, isMarked, SaveRow, SecretField, Select, TextArea } from "./fields";
import useMovePanel from "./move-panel";
import SortForm from "./sort-form";
import Toggle from "./toggle";

const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

function RowButtons({ kind, item, index, count }) {
  const text = useText();
  const { run, busy } = useEditor();
  const move = (by) => run({ action: "move", kind, path: item.path, by });
  return (
    <>
      <button
        type="button"
        className="sp-icon-button"
        aria-label={`${text("moveUp")}: ${item.name}`}
        disabled={busy || index === 0}
        onClick={() => move(-1)}
      >
        <MdArrowUpward />
      </button>
      <button
        type="button"
        className="sp-icon-button"
        aria-label={`${text("moveDown")}: ${item.name}`}
        disabled={busy || index === count - 1}
        onClick={() => move(1)}
      >
        <MdArrowDownward />
      </button>
    </>
  );
}

// Bookmarks put in a group by hand stay there when the rest is sorted.
function useKeep() {
  const { appearance, change, save } = useAppearance();
  return (name) => {
    if (appearance.linksKept.includes(name)) return;
    change({ linksKept: [...appearance.linksKept, name] });
    save();
  };
}

// The group of a bookmark, changed right in the list.
function LinkGroup({ item }) {
  const text = useText();
  const { data, run, busy } = useEditor();
  const keep = useKeep();
  return (
    <select
      className="sp-list-group"
      aria-label={`${text("sortPlace")}: ${item.name}`}
      value={item.path.slice(0, -1).join(".")}
      disabled={busy}
      onChange={async ({ target }) => {
        const change = { action: "place", kind: "bookmarks", path: item.path, parent: toPath(target.value) };
        if (await run({ ...change, index: Number.MAX_SAFE_INTEGER })) keep(item.name);
      }}
    >
      {groupChoices(data.bookmarks).map(([path, name]) => (
        <option key={path} value={path}>
          {name}
        </option>
      ))}
    </select>
  );
}

// What was unfolded and what was opened there, seen again after coming back.
const holds = (path, within) => Boolean(within) && path.every((step, place) => within[place] === step);
const wasLeft = (item, view) =>
  view.item === item.name && holds(item.path.slice(0, -1), view.within) && view.within.length === item.path.length - 1;

function Entries({ kind, items, page }) {
  const text = useText();
  const { view, go } = useEditor();
  if (!items.length) return <p className="sp-hint">{text("empty")}</p>;
  return (
    <ul className="sp-list">
      {items.map((item, index) => (
        <li key={item.path.join("-")}>
          {item.group ? (
            <details open={holds(item.path, view.within) || undefined}>
              <summary>{item.name}</summary>
              <Entries kind={kind} items={item.items} page={page} />
              <AddEntry kind={kind} parent={item.path} page={page} />
            </details>
          ) : (
            <div className="sp-list-row" data-left={wasLeft(item, view) || undefined}>
              <button type="button" className="sp-list-main" onClick={() => go({ page, entry: item })}>
                {item.title || item.name}
                {item.title && item.main?.label && item.main.label !== item.title ? ` · ${item.main.label}` : ""}
              </button>
              {kind === "bookmarks" && <LinkGroup item={item} />}
              <RowButtons kind={kind} item={item} index={index} count={items.length} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

const addLabels = { services: "addService", bookmarks: "addBookmark" };

function AddEntry({ kind, parent, page }) {
  const text = useText();
  const { go } = useEditor();
  return (
    <button type="button" className="sp-button" onClick={() => go({ page, parent })}>
      <MdAdd />
      {text(addLabels[kind])}
    </button>
  );
}

function AddGroup({ kind, label }) {
  const text = useText();
  const { run, busy } = useEditor();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  const id = useId();
  return (
    <form
      className="sp-add"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!(await run({ action: "addGroup", kind, name, icon }))) return;
        setName("");
        setIcon("");
      }}
    >
      <label htmlFor={id}>{text(label)}</label>
      <div className="sp-row">
        <input id={id} value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
        <button type="submit" className="sp-button" disabled={busy || !name.trim()}>
          <MdAdd />
          {text(label)}
        </button>
      </div>
      {name.trim().length > 1 && <SectionIcon name={name} value={icon} onChange={setIcon} />}
    </form>
  );
}

// The order on the page: names in the layout first, then the rest as they stand in their files.
function Groups({ kind, page }) {
  const text = useText();
  const { view, data, run, go, busy } = useEditor();
  const order = displayOrder(data);
  const groups = data[kind].filter((item) => item.group).sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));

  const move = (index, by) => {
    const names = [...order];
    const from = names.indexOf(groups[index].name);
    const to = names.indexOf(groups[index + by].name);
    [names[from], names[to]] = [names[to], names[from]];
    run({ action: "order", names });
  };

  const groupId = useId();
  return groups.map((group, index) => {
    const open = view.group === group.name;
    const contentId = `${groupId}-${index}`;
    // One section at a time is unfolded; going back folds it.
    const toggle = () => go({ page: view.page, group: open ? undefined : group.name });
    return (
      <div key={group.name} className="sp-group" data-open={open}>
        <div className="sp-group-head">
          <div className="sp-group-left">
            <button
              type="button"
              className="sp-group-name"
              title={group.name}
              aria-expanded={open}
              aria-controls={contentId}
              onClick={toggle}
            >
              {data.layout[group.name]?.icon && (
                <ResolvedIcon icon={data.layout[group.name].icon} width={22} height={22} alt="" />
              )}
              <span>{group.name}</span>
            </button>
            <button
              type="button"
              className="sp-group-edit"
              aria-label={`${text("groupLook")}: ${group.name}`}
              title={text("groupLook")}
              onClick={() => go({ page: "group", kind, entry: group })}
            >
              <MdEdit aria-hidden="true" />
              <span>{text("groupLook")}</span>
            </button>
          </div>
          <div className="sp-group-order">
            <button
              type="button"
              className="sp-icon-button"
              aria-label={`${text("moveUp")}: ${group.name}`}
              disabled={busy || index === 0}
              onClick={() => move(index, -1)}
            >
              <MdArrowUpward aria-hidden="true" />
            </button>
            <button
              type="button"
              className="sp-icon-button"
              aria-label={`${text("moveDown")}: ${group.name}`}
              disabled={busy || index === groups.length - 1}
              onClick={() => move(index, 1)}
            >
              <MdArrowDownward aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            className="sp-group-count"
            aria-label={`${group.name} (${group.items.length})`}
            aria-expanded={open}
            aria-controls={contentId}
            onClick={toggle}
          >
            <small>{group.items.length}</small>
            <MdChevronRight aria-hidden="true" />
          </button>
        </div>
        <div id={contentId} className="sp-group-content" hidden={!open}>
          {open && (
            <>
              <Entries kind={kind} items={group.items} page={page} />
              <AddEntry kind={kind} parent={group.path} page={page} />
            </>
          )}
        </div>
      </div>
    );
  });
}

function Home() {
  const text = useText();
  const { data, go, undo, busy } = useEditor();
  const links = [
    ["bookmarks", "bookmarks"],
    ["hosts", "hostsTitle"],
    ["widgets", "headerWidgets"],
  ];
  return (
    <>
      <p className="sp-hint">
        {text("editHint")} {text("dragHint")}
      </p>
      {Object.entries(data.broken).map(([name, reason]) => (
        <p key={name} role="alert" className="sp-alert">
          {text("broken")} {name}. {reason}
        </p>
      ))}
      <button type="button" className="sp-button" disabled={busy || !data.canUndo} onClick={undo}>
        <MdUndo />
        {text("undo")}
      </button>
      <h3>{text("services")}</h3>
      <Groups kind="services" page="service" />
      <AddGroup kind="services" label="addSection" />
      <nav className="sp-links">
        {links.map(([page, label]) => (
          <button key={page} type="button" onClick={() => go({ page })}>
            {text(label)}
            <MdChevronRight aria-hidden="true" />
          </button>
        ))}
      </nav>
    </>
  );
}

function groupChoices(items, prefix = "") {
  return items
    .filter((item) => item.group)
    .flatMap((item) => [
      [item.path.join("."), `${prefix}${item.name}`],
      ...groupChoices(item.items, `${prefix}${item.name} › `),
    ]);
}

const toPath = (value) => value.split(".").filter(Boolean).map(Number);

const popular = Object.keys(applications).filter(hasIcon);
const shownIcons = 48;

function IconChoice({ icon, value, onChange, title }) {
  const { theme } = useAppearance();
  const name = packName(icon);
  return (
    <button
      type="button"
      title={title ?? name ?? icon}
      aria-label={title ?? name ?? icon}
      aria-pressed={value === icon || (name !== null && packName(value) === name)}
      onClick={() => onChange(icon)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={name ? iconUrl(readable(name, theme?.mode) || name) : icon}
        alt=""
        width="28"
        height="28"
        loading="lazy"
      />
    </button>
  );
}

export function IconField({ value, onChange, found, searching, onFind }) {
  const text = useText();
  const query = value.startsWith("/")
    ? ""
    : value
        .toLowerCase()
        .replace(/\.\w+$/, "")
        .trim();
  const matches =
    query && !hasIcon(query)
      ? iconNames
          .filter((name) => name.includes(query))
          .sort((left, right) => left.indexOf(query) - right.indexOf(query) || left.length - right.length)
      : popular;
  return (
    <>
      <Field label={text("icon")} help={text("iconHelp")} value={value} onChange={onChange} />
      {onFind && (
        <button type="button" className="sp-button" disabled={searching} onClick={onFind}>
          {text(searching ? "findingIcon" : "findIcon")}
        </button>
      )}
      {found?.length > 0 && (
        <>
          <p className="sp-hint">{text("foundIcons")}</p>
          <div className="sp-icons">
            {found.map((icon) => (
              <IconChoice key={icon} icon={icon} value={value} onChange={onChange} />
            ))}
          </div>
        </>
      )}
      {found?.length === 0 && <p className="sp-hint">{text("noIconFound")}</p>}
      <div className="sp-icons">
        {matches.slice(0, shownIcons).map((name) => (
          <IconChoice key={name} icon={`${name}.png`} value={value} onChange={onChange} />
        ))}
      </div>
    </>
  );
}

// Icons that fit the name of a section; nothing has to be chosen.
function SectionIcon({ name, value, onChange, more = false }) {
  const text = useText();
  const suggested = suggestIcons(name);
  const own = value && !suggested.includes(value) ? [value] : [];
  const choices = (icons) =>
    icons.map((icon) => (
      <button
        key={icon}
        type="button"
        title={icon.replace(/^mdi-/, "")}
        aria-label={icon.replace(/^mdi-/, "")}
        aria-pressed={value === icon}
        onClick={() => onChange(value === icon ? "" : icon)}
      >
        <ResolvedIcon icon={icon} width={26} height={26} />
      </button>
    ));
  return (
    <div className="sp-field">
      <b>{text("sectionIcon")}</b>
      <div className="sp-icons">{choices([...own, ...suggested])}</div>
      {more && (
        <>
          <details className="sp-help">
            <summary>{text("allIcons")}</summary>
            <div className="sp-icons">{choices(sectionIcons.map((icon) => `mdi-${icon}`))}</div>
          </details>
          <details className="sp-help">
            <summary>{text("otherIcon")}</summary>
            <IconField value={value} onChange={onChange} />
          </details>
        </>
      )}
    </div>
  );
}

// Looks for a fitting icon when the name or address is filled in. A choice of one's own is never replaced.
function useIconFinder({ name, href, icon, setIcon }) {
  const [found, setFound] = useState(null);
  const [searching, setSearching] = useState(false);
  const automatic = useRef(!icon);
  const last = useRef(`${name}|${href}`);
  const running = useRef(null);

  const find = (forced) => {
    const key = `${name}|${href}`;
    if (!forced && (key === last.current || !automatic.current)) return running.current;
    if (!name.trim() && !href.trim()) return null;
    last.current = key;
    setSearching(true);
    const search = request("/api/spdpage/find-icon", json("POST", { name, href }))
      .then(({ ok, data }) => (ok ? data.icons : []))
      .catch(() => [])
      .then((icons) => {
        if (running.current !== search) return null; // a newer search is on its way
        setFound(icons);
        setSearching(false);
        if ((forced || automatic.current) && icons[0]) {
          setIcon(icons[0]);
          return icons[0];
        }
        return null;
      });
    running.current = search;
    return search;
  };

  const choose = (value) => {
    automatic.current = value === "";
    setIcon(value);
  };
  return { found, searching, find, choose, running };
}

// The icons of the games themselves. The one of the chosen game is set when there is no icon yet, and changes with the game.
function GameIcons({ type, game, value, onChange }) {
  const text = useText();
  const [icons, setIcons] = useState([]);
  const last = useRef(null);
  useEffect(() => {
    let away = false;
    request("/api/spdpage/find-icon", json("POST", { widget: type }))
      .then(({ ok, data }) => !away && setIcons(ok ? data.icons : []))
      .catch(() => {});
    return () => {
      away = true;
    };
  }, [type]);
  useEffect(() => {
    if (icons.length === 0) return;
    const before = last.current;
    last.current = game;
    const fitting = icons.find((icon) => icon.game === game) ?? icons[0];
    const changed = before !== null && before !== game && icons.some(({ icon }) => icon === value);
    if (!value || changed) onChange(fitting.icon);
    // Only new icons or another game may change the choice, not the choice itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [icons, game]);
  if (icons.length === 0) return null;
  return (
    <div className="sp-field">
      <b>{text("gameIcons")}</b>
      <div className="sp-icons">
        {icons.map(({ name, icon }) => (
          <IconChoice key={name} title={name} icon={icon} value={value} onChange={onChange} />
        ))}
      </div>
    </div>
  );
}

// Service widgets append their API path, except custom or direct-endpoint widgets.
function widgetBaseUrl(type, option) {
  return (
    option.name === "url" &&
    option.kind === "string" &&
    !["customapi", "feed", "nintendo", "minecraft"].includes(type) &&
    /^https?(?:\[s\])?:\/\//i.test(option.example ?? "")
  );
}

// Every second number; another one written by hand stays on the list, so that the form shows the truth.
const countsWith = (now) =>
  Array.from({ length: MOST }, (_, index) => index + 1)
    .filter((count) => count % 2 === 0 || count === now)
    .map((count) => [String(count), String(count)]);

function WidgetFields({ widget, onChange, identity }) {
  const text = useText();
  const { t } = useTranslation();
  const canonicalType = canonicalWidgetType(widget.type);
  const known = widgetOptions[canonicalType];
  const added = integrations[widget.type];
  const own = [
    "extended",
    ...(knowledgeTypes.includes(widget.type) ? ["knowledgeDetails"] : []),
    ...(opsTypes.includes(widget.type) ? opsOptions : []),
    ...(hasMetricHistory(widget.type) ? ["metricHistory"] : []),
    ...(hasQuoteDetails(widget.type) ? ["quoteDetails"] : []),
    "showCount",
    "mediaDetails",
    ...plexCounts,
    "downloadsBy",
    ...(serverFields[widget.type] ? serverOptions : []),
    ...(widget.type === "netdata"
      ? ["netdataHosts", "netdataReadings", "netdataCharts", "netdataPeriod", "netdataTrafficUnit", "netdataAgents"]
      : []),
    ...(widget.type === "uptimekuma" ? kumaOptions : []),
    ...(backupTypes.includes(widget.type) ? backupOptions : []),
    ...(widget.type === "peanut" ? ["peanutDetails", "peanutCharts"] : []),
    ...networkOptions(widget.type),
    ...(widget.type === "dozzle" ? ["authMode"] : []),
  ]; // these have their place below
  const names = (known?.options ?? []).filter(({ name, kind }) => kind !== "yaml" && !own.includes(name));
  const others = Object.keys(widget.values).filter(
    (name) => !own.includes(name) && !names.some((option) => option.name === name),
  );
  const set = (name, value) => onChange({ ...widget, values: { ...widget.values, [name]: value } });
  const { appearance } = useAppearance();
  const { busy } = useEditor();
  const offered = known && (widget.fields !== undefined || widget.type === "netdata") ? fieldsOf(widget, known) : [];
  const shown = known ? shownOf(widget, known).filter((name) => offered.includes(name)) : [];
  const extended = isExtended({ type: widget.type, extended: widget.values.extended });
  const windowed = appearance.preview !== "off";
  const more = hasExtended(widget.type) || hasLists(widget.type);
  const examples = (known?.options ?? []).filter((option) => option.kind === "yaml").map((option) => option.name);

  return (
    <>
      {(known?.help || known?.link) && (
        <div className="sp-help">
          <b>{text("keyHelp")}</b>
          {added ? (
            <p>{say(added.help, text.language)}</p>
          ) : (
            known.help && <p>{widgetHelpText(canonicalType, known.help, text.language)}</p>
          )}
          {known.link && (
            <a href={known.link} target="_blank" rel="noreferrer">
              {known.link}
            </a>
          )}
        </div>
      )}
      {[...names, ...others.map((name) => ({ name }))].map((option) => {
        const dozzleCredential = widget.type === "dozzle" && ["username", "password"].includes(option.name);
        const value = widget.values[option.name] ?? "";
        const title = added?.labels?.[option.name]
          ? say(added.labels[option.name], text.language)
          : widgetOptionLabel(option.name, text.language);
        const label = option.optional ? `${title} (${text("optional")})` : title;
        if (option.secret || isMarked(value)) {
          return (
            <SecretField
              key={option.name}
              label={label}
              value={value}
              required={dozzleCredential}
              onChange={(next) => set(option.name, next)}
            />
          );
        }
        if (option.kind === "boolean")
          return (
            <BooleanField key={option.name} label={label} value={value} onChange={(next) => set(option.name, next)} />
          );
        if (option.choices) {
          return (
            <Select
              key={option.name}
              label={label}
              value={value || option.choices[0][0]}
              options={option.choices.map(([id, name]) => [
                id,
                added?.choices?.[option.name]?.[id]
                  ? say(added.choices[option.name][id], text.language)
                  : widgetChoiceLabel(name, text.language),
              ])}
              onChange={(next) => set(option.name, next)}
            />
          );
        }
        return (
          <Field
            key={option.name}
            label={label}
            value={value}
            placeholder={option.example}
            required={dozzleCredential}
            help={widgetBaseUrl(widget.type, option) ? text("widgetBaseUrlHint") : undefined}
            onChange={(next) => set(option.name, next)}
          />
        );
      })}
      {more && (
        <div className="sp-widget-mode">
          <div className="sp-widget-view-row">
            <Select
              label={text("look_view")}
              value={extended ? "extended" : "standard"}
              options={[
                ["standard", text("look_standard")],
                ["extended", text("look_extended")],
              ]}
              onChange={(next) => set("extended", next === "extended" ? "true" : hasLists(widget.type) ? "false" : "")}
            />
            <button type="submit" className="sp-button sp-primary" aria-label={text("look_save")} disabled={busy}>
              {text("save")}
            </button>
          </div>
          <p className="sp-hint">
            {text(extended ? "look_moreOn" : windowed ? "look_moreOff" : "look_standardNoPreview")}
          </p>
        </div>
      )}
      {offered.length > 0 && (
        <fieldset className="sp-widget-basic">
          <legend>{text("fields")}</legend>
          <p className="sp-hint">{text("fieldsHelp")}</p>
          {widget.type === "netdata" && (
            <Select
              label={netdataText(text.language, "trafficUnits")}
              value={trafficUnit(widget.values.netdataTrafficUnit)}
              options={trafficUnits.map((unit) => [
                unit,
                unit === "auto" ? netdataText(text.language, "trafficUnitsAuto") : unit,
              ])}
              onChange={(next) =>
                onChange({ ...widget, fields: shown, values: { ...widget.values, netdataTrafficUnit: next } })
              }
            />
          )}
          <div className="sp-checks">
            {offered.map((name) => (
              <Toggle
                key={name}
                checked={shown.includes(name)}
                onChange={(next) =>
                  onChange({
                    ...widget,
                    ...(widget.type === "netdata"
                      ? {
                          values: {
                            ...widget.values,
                            netdataTrafficUnit: trafficUnit(widget.values.netdataTrafficUnit),
                          },
                        }
                      : {}),
                    fields: offered.filter((other) => (other === name ? next : shown.includes(other))),
                  })
                }
              >
                {widgetFieldLabel(t, canonicalType, name, widget.values)}
              </Toggle>
            ))}
          </div>
        </fieldset>
      )}
      {more && (
        <section className="sp-widget-details" aria-label={text("look_additional")}>
          <h4>{text("look_additional")}</h4>
          {knowledgeTypes.includes(widget.type) && (
            <fieldset>
              <legend>{knowledgeLabel("heading", text.language)}</legend>
              <div className="sp-checks">
                {knowledgeFields[widget.type].map((key) => (
                  <Toggle
                    key={key}
                    checked={knowledgeSelected(widget.type, widget.values.knowledgeDetails).includes(key)}
                    onChange={(enabled) =>
                      set(
                        "knowledgeDetails",
                        knowledgeChange(widget.type, widget.values.knowledgeDetails, key, enabled),
                      )
                    }
                  >
                    {knowledgeLabel(key, text.language)}
                  </Toggle>
                ))}
              </div>
            </fieldset>
          )}
          {hasQuoteDetails(widget.type) && (
            <fieldset>
              <legend>{quoteLabel("heading", text.language)}</legend>
              <p className="sp-hint">{quoteLabel("hint", text.language)}</p>
              <div className="sp-checks">
                {Object.keys(quoteFields[widget.type]).map((id) => (
                  <Toggle
                    key={id}
                    checked={quoteSelected(widget.type, widget.values.quoteDetails).includes(id)}
                    onChange={(enabled) =>
                      set("quoteDetails", quoteChange(widget.type, widget.values.quoteDetails, id, enabled))
                    }
                  >
                    {quoteLabel(id, text.language)}
                  </Toggle>
                ))}
              </div>
            </fieldset>
          )}
          {hasMetricHistory(widget.type) && (
            <fieldset>
              <legend>{text("metricHistory")}</legend>
              <p className="sp-hint">{text("metricHistoryHint")}</p>
              {metricRequiresOptIn(widget.type) && <p className="sp-hint">{metricPrivacyHint(text.language)}</p>}
              <div className="sp-checks">
                {metricOptions(widget.type, widget.values.method).map((id) => (
                  <Toggle
                    key={id}
                    checked={selectedMetrics(widget.type, widget.values.metricHistory, widget.values.method).includes(
                      id,
                    )}
                    onChange={(next) =>
                      set(
                        "metricHistory",
                        selectMetric(widget.type, widget.values.metricHistory, id, next, widget.values.method),
                      )
                    }
                  >
                    {metricLabel(t, id)}
                  </Toggle>
                ))}
              </div>
            </fieldset>
          )}
          {widget.type === "qbittorrent" && (
            <Select
              label={text("downloadsBy")}
              value={widget.values.downloadsBy === "progress" ? "progress" : "speed"}
              options={["speed", "progress"].map((id) => [id, text(`downloadsBy_${id}`)])}
              onChange={(next) => set("downloadsBy", next)}
            />
          )}
          {widget.type === "uptimekuma" && (
            <fieldset>
              <legend>{text("kumaFilters")}</legend>
              <Field
                label={text("kumaGroups")}
                help={text("kumaFilterHelp")}
                value={widget.values.kumaGroups ?? ""}
                onChange={(next) => set("kumaGroups", next)}
              />
              <Field
                label={text("kumaMonitors")}
                help={text("kumaFilterHelp")}
                value={widget.values.kumaMonitors ?? ""}
                onChange={(next) => set("kumaMonitors", next)}
              />
              <Select
                label={text("kumaHistoryCount")}
                value={String(kumaHistoryCount(widget.values))}
                options={Array.from({ length: 100 }, (_, i) => [String(i + 1), String(i + 1)])}
                onChange={(next) => set("kumaHistoryCount", next)}
              />
              <div className="sp-checks">
                {Object.keys(kumaSwitches).map((name) => (
                  <Toggle
                    key={name}
                    checked={kumaEnabled(widget.values, name)}
                    onChange={(next) => set(name, String(next))}
                  >
                    {text(name)}
                  </Toggle>
                ))}
              </div>
            </fieldset>
          )}
          {networkSections[widget.type] && (
            <fieldset>
              <legend>{text("networkSettings")}</legend>
              <Select
                label={text("networkRowCount")}
                value={String(networkCount(widget.values))}
                options={Array.from({ length: 20 }, (_, i) => [String(i + 1), String(i + 1)])}
                onChange={(next) => set("networkRowCount", next)}
              />
              {widget.type === "homeassistant" && (
                <Field
                  label={text("networkEntityIds")}
                  help={text("networkEntityHelp")}
                  value={widget.values.networkEntityIds ?? ""}
                  onChange={(next) => set("networkEntityIds", next)}
                />
              )}
              <div className="sp-checks">
                {networkSections[widget.type].map((name) => (
                  <Toggle
                    key={name}
                    checked={networkEnabled(widget.values, name)}
                    onChange={(next) => set(name, String(next))}
                  >
                    {text(name)}
                  </Toggle>
                ))}
              </div>
            </fieldset>
          )}
          {widget.type === "speedtest" && (
            <Select
              label={text("countSpeedtests")}
              help={text("countSpeedtestsHelp")}
              value={String(speedtestCount(widget.values))}
              options={Array.from({ length: MOST }, (_, i) => [String(i + 1), String(i + 1)])}
              onChange={(next) => set("showCount", next)}
            />
          )}
          {backupTypes.includes(widget.type) && (
            <fieldset>
              <legend>{backupLabel("options", text.language)}</legend>
              <Select
                label={text("countRecent")}
                value={String(backupCount(widget.values))}
                options={Array.from({ length: 10 }, (_, i) => [String(i + 1), String(i + 1)])}
                onChange={(next) => set("showCount", next)}
              />
              <div className="sp-checks">
                {backupOptions
                  .filter((name) => {
                    if (["backupHistory", "backupStores"].includes(name))
                      return ["backrest", "proxmoxbackupserver"].includes(widget.type);
                    if (name === "backupJobs") return widget.type !== "proxmoxbackupserver";
                    return true;
                  })
                  .map((name) => (
                    <Toggle
                      key={name}
                      checked={backupEnabled(widget.values, name)}
                      onChange={(next) => set(name, String(next))}
                    >
                      {backupLabel(name, text.language)}
                    </Toggle>
                  ))}
              </div>
            </fieldset>
          )}
          {mediaExtraOptions[widget.type] && (
            <fieldset>
              <legend>{text("ext_mediaDetails")}</legend>
              {widget.type !== "kavita" && (
                <Select
                  label={text("ext_mediaCount")}
                  value={String(countOf(widget.values, MOST) ?? 5)}
                  options={Array.from({ length: MOST }, (_, i) => [String(i + 1), String(i + 1)])}
                  onChange={(next) => set("showCount", next)}
                />
              )}
              {mediaExtraOptions[widget.type].map((name) => {
                const selected = selectedMediaDetails({ ...widget.values, type: widget.type });
                return (
                  <Toggle
                    key={name}
                    checked={selected.includes(name)}
                    onChange={(next) =>
                      set(
                        "mediaDetails",
                        (next ? [...selected, name] : selected.filter((item) => item !== name)).join(",") || "none",
                      )
                    }
                  >
                    {name.startsWith("ext_") ? text(name) : t(name)}
                  </Toggle>
                );
              })}
            </fieldset>
          )}
          {hasCount(widget.type) && (
            <Select
              label={text(hasPhotos(widget.type) ? "countPhotos" : "countRecent")}
              help={text("countAutoHelp")}
              value={String(countOf(widget.values, MOST) ?? "")}
              options={[["", text("countAuto")], ...countsWith(countOf(widget.values, MOST))]}
              onChange={(next) => set("showCount", next)}
            />
          )}
          {widget.type === "plex" && (
            <fieldset>
              <legend>{text("countPlex")}</legend>
              <p className="sp-hint">{text("countAutoHelp")}</p>
              <div className="sp-counts">
                {plexCounts.map((name) => (
                  <Select
                    key={name}
                    label={text(name)}
                    value={isOff(widget.values[name]) ? "0" : String(countOf(widget.values, MOST, name) ?? "")}
                    options={[
                      ["", text("countAuto")],
                      ["0", text("countNone")],
                      ...countsWith(countOf(widget.values, MOST, name)),
                    ]}
                    onChange={(next) => set(name, next)}
                  />
                ))}
              </div>
            </fieldset>
          )}
          {widget.type === "peanut" && (
            <fieldset>
              <legend>{peanutLabel(peanutCopy.options, text.language)}</legend>
              <p className="sp-hint">{peanutLabel(peanutCopy.hint, text.language)}</p>
              {peanutGroups.map(({ id, label, fields }) => (
                <div key={id}>
                  <h4>{peanutLabel(label, text.language)}</h4>
                  <div className="sp-checks">
                    {fields.map((field) => (
                      <Toggle
                        key={field.id}
                        checked={selectedPeanutFields(widget.values.peanutDetails).includes(field.id)}
                        onChange={(next) =>
                          set("peanutDetails", peanutFieldSelection(widget.values.peanutDetails, field.id, next))
                        }
                      >
                        {peanutLabel(field.label, text.language)}
                      </Toggle>
                    ))}
                  </div>
                </div>
              ))}
            </fieldset>
          )}
          {widget.type === "peanut" && (
            <fieldset>
              <legend>{peanutLabel(peanutChartCopy.options, text.language)}</legend>
              <p className="sp-hint">{peanutLabel(peanutChartCopy.hint, text.language)}</p>
              <div className="sp-checks">
                {chartIds.map((id) => (
                  <Toggle
                    key={id}
                    checked={selectedPeanutCharts(widget.values.peanutCharts).includes(id)}
                    onChange={(next) => set("peanutCharts", peanutChartSelection(widget.values.peanutCharts, id, next))}
                  >
                    {peanutLabel(peanutFieldById[id].label, text.language)}
                  </Toggle>
                ))}
              </div>
            </fieldset>
          )}
          {opsTypes.includes(widget.type) && <OpsEditor type={widget.type} values={widget.values} set={set} />}
          {serverFields[widget.type] && (
            <ServerEditor identity={identity} type={widget.type} values={widget.values} set={set} />
          )}
          {widget.type === "netdata" && <NetdataEditor identity={identity} values={widget.values} set={set} />}
        </section>
      )}
      <TextArea
        label={text("moreWidget")}
        value={widget.extra}
        help={examples.map((name) => widgetOptionLabel(name, text.language)).join(", ")}
        onChange={(extra) => onChange({ ...widget, extra })}
      />
      {known && (
        <a
          className="sp-docs"
          href={
            added ? guideFor(widget.type, text.language) : `https://gethomepage.dev/widgets/services/${known.page}/`
          }
          target="_blank"
          rel="noreferrer"
        >
          {text("docs")}: {known.title}
        </a>
      )}
    </>
  );
}

const emptyWidget = { type: "", values: {}, fields: null, extra: "" };

function EntryForm({ kind, groupLabel, fields }) {
  const text = useText();
  const { view, data, run, go, busy } = useEditor();
  const { entry } = view;
  const [name, setName] = useState(entry?.name ?? "");
  const [main, setMain] = useState(entry?.main ?? {});
  const [extra, setExtra] = useState(entry?.extra ?? "");
  const [widget, setWidget] = useState(entry?.widget ?? emptyWidget);
  const [parent, setParent] = useState((entry ? entry.path.slice(0, -1) : view.parent).join("."));
  const set = (key) => (value) => setMain((current) => ({ ...current, [key]: value }));
  const icons = useIconFinder({ name, href: main.href ?? "", icon: main.icon, setIcon: set("icon") });
  const keep = useKeep();
  const originalGroup =
    entry &&
    groupChoices(data.services ?? [])
      .find(([path]) => path === entry.path.slice(0, -1).join("."))?.[1]
      .split(" › ")
      .at(-1);
  const identity =
    entry?.widget?.type === widget.type &&
    (widget.type === "netdata" || serverFields[widget.type]) &&
    entry.widget.values.url === widget.values.url &&
    originalGroup
      ? { service_group: originalGroup, service_name: entry.name, index: 0 }
      : null;
  const types = Object.entries(widgetOptions).map(([type, { title }]) => [type, title]);
  if (widget.type && !widgetOptions[widget.type]) types.push([widget.type, widget.type]);
  types.sort((a, b) => a[1].localeCompare(b[1]));

  const save = async (event) => {
    event.preventDefault();
    // Saving straight after typing the address still gets the icon.
    const icon = main.icon || (await icons.find(false)) || "";
    const change = {
      action: "save",
      kind,
      path: entry?.path,
      parent: toPath(parent),
      name,
      entry: {
        main: { ...main, icon },
        extra,
        ...(kind === "services" ? { widget: widget.type ? widget : null } : {}),
      },
    };
    if (!(await run(change))) return;
    if (kind === "bookmarks" && entry && parent !== entry.path.slice(0, -1).join(".")) keep(name.trim());
    // Back to the section where it is now, which may be another one than before.
    const place = { page: kind === "bookmarks" ? "bookmark" : "service", parent: toPath(parent) };
    go({ ...upFrom(place, data), item: name.trim() });
  };

  return (
    <form onSubmit={save}>
      <Field
        label={text("name")}
        value={name}
        required
        maxLength={120}
        onChange={setName}
        onBlur={() => icons.find(false)}
      />
      {fields.map((key) => (
        <Field
          key={key}
          label={text(key)}
          value={main[key] ?? ""}
          placeholder={key === "href" ? "http://192.168.1.10:8080" : undefined}
          inputMode={key === "href" ? "url" : undefined}
          onChange={set(key)}
          onBlur={key === "href" ? () => icons.find(false) : undefined}
        />
      ))}
      {kind === "bookmarks" && privateAddress(main.comment, main.href) && (
        <button
          type="button"
          className="sp-button"
          onClick={() => copyAddress(privateAddress(main.comment, main.href))}
        >
          {text("copyAddress")}
        </button>
      )}
      <Select
        focusGroup={view.focusGroup}
        label={text(groupLabel)}
        value={parent}
        options={groupChoices(data[kind])}
        onChange={setParent}
      />
      <IconField
        value={main.icon ?? ""}
        onChange={icons.choose}
        found={icons.found}
        searching={icons.searching}
        onFind={() => icons.find(true)}
      />
      {kind === "services" && (
        <>
          <Select
            label={text("widget")}
            value={widget.type}
            options={[["", text("noWidget")], ...types]}
            onChange={(type) =>
              setWidget(
                type === entry?.widget?.type
                  ? entry.widget
                  : { ...emptyWidget, type, values: { url: main.href ?? "" } },
              )
            }
          />
          {gameIcons[widget.type] && (
            <GameIcons
              key={widget.type}
              type={widget.type}
              game={widget.values.game || (widget.type === "wargaming" ? "wot" : "")}
              value={main.icon ?? ""}
              onChange={icons.choose}
            />
          )}
          {widget.type && <WidgetFields widget={widget} onChange={setWidget} identity={identity} />}
        </>
      )}
      {kind === "services" && (
        <Field
          label={text("siteMonitor")}
          help={text("siteMonitorHelp")}
          value={main.siteMonitor ?? ""}
          inputMode="url"
          onChange={set("siteMonitor")}
        />
      )}
      <TextArea label={text(kind === "services" ? "moreTile" : "more")} value={extra} onChange={setExtra} />
      <SaveRow
        busy={busy}
        onDelete={
          entry &&
          (async () => {
            if (await run({ action: "delete", kind, path: entry.path })) {
              go({ ...upFrom(view, data), item: undefined });
            }
          })
        }
      />
    </form>
  );
}

function GroupForm() {
  const text = useText();
  const { view, data, run, go, busy } = useEditor();
  const { entry, kind } = view;
  const layout = data.layout[entry.name] ?? {};
  const [name, setName] = useState(entry.name);
  const [icon, setIcon] = useState(layout.icon ?? "");
  const [folded, setFolded] = useState(layout.initiallyCollapsed === true);
  const [hidden, setHidden] = useState(layout.hideOnHome === true);
  const back = { page: kind === "bookmarks" ? "bookmarks" : "home" };

  const { appearance, change, save } = useAppearance();
  const values = {
    ...(icon !== (layout.icon ?? "") ? { icon } : {}),
    ...(folded !== (layout.initiallyCollapsed === true) ? { initiallyCollapsed: folded } : {}),
    ...(kind === "services" && hidden !== (layout.hideOnHome === true) ? { hideOnHome: hidden } : {}),
  };
  const lookChanged = Object.keys(values).length > 0;

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const title = name.trim();
        if (title !== entry.name || lookChanged) {
          if (
            !(await run({
              action: "rename",
              kind,
              path: entry.path,
              name: title,
              values: lookChanged ? values : undefined,
            }))
          )
            return;
        }
        if (kind === "bookmarks" && title !== entry.name && appearance.menuOrder) {
          change({ menuOrder: renamedInMenu(appearance.menuOrder, entry.name, title) });
          save();
        }
        go({ ...back, group: title });
      }}
    >
      <Field label={text("name")} value={name} required maxLength={120} onChange={setName} />
      <SectionIcon name={name} value={icon} onChange={setIcon} more />
      <Toggle checked={folded} onChange={setFolded}>
        {text("collapsed")}
      </Toggle>
      {kind === "services" && (
        <Toggle checked={hidden} onChange={setHidden}>
          {text("hideOnHome")}
        </Toggle>
      )}
      <SaveRow
        busy={busy}
        onDelete={async () => {
          if (await run({ action: "delete", kind, path: entry.path })) go(back);
        }}
      />
    </form>
  );
}

// Kept with the look of the page, but set where the links themselves are.
function LinksLook() {
  const text = useText();
  const { active, appearance, change, save, status } = useAppearance();
  const { data, run } = useEditor();
  const names = (
    <Toggle
      checked={data.general.bookmarksStyle !== "icons"}
      onChange={(next) => run({ action: "general", values: { bookmarksStyle: next ? "" : "icons" } })}
    >
      {text("linkNames")}
    </Toggle>
  );
  if (!active) return names;
  const set = (values) => {
    change(values);
    save();
  };
  return (
    <>
      <Choice
        label={text("places")}
        value={appearance.bookmarks}
        options={["above", "below", "bottom"].map((id) => [id, text(`links_${id}`)])}
        onChange={(bookmarks) => set({ bookmarks })}
      />
      {appearance.bookmarks !== "bottom" && (
        <Choice
          label={text("linksView")}
          value={appearance.linksView}
          options={["small", "large", "single"].map((id) => [id, text(`links_${id}`)])}
          onChange={(linksView) => set({ linksView })}
        />
      )}
      {appearance.bookmarks !== "bottom" && appearance.linksView !== "single" && (
        <Choice
          label={text("linksAlign")}
          value={appearance.linksAlign}
          options={["left", "center", "right"].map((id) => [id, text(`side_${id}`)])}
          onChange={(linksAlign) => set({ linksAlign })}
        />
      )}
      {names}
      <p className="sp-hint" role="status">
        {status && text(status)}
      </p>
    </>
  );
}

// The bookmarks menu: how it opens, and an order of its own.
function MenuSettings() {
  const text = useText();
  const { data } = useEditor();
  const { appearance, change, save } = useAppearance();
  const own = appearance.menuOrder;
  // As on the page: names in the layout first, then as they stand in bookmarks.yaml.
  const shown = displayOrder({ ...data, services: [] });
  const groups = menuGroups(
    data.bookmarks
      .filter((group) => group.group)
      .sort((left, right) => shown.indexOf(left.name) - shown.indexOf(right.name))
      .map(({ name, items }) => ({ name, bookmarks: items })),
    own,
  );
  const set = (values) => {
    change(values);
    save();
  };
  const swapped = (items, index, by) => {
    const names = items.map((item) => item.name);
    [names[index], names[index + by]] = [names[index + by], names[index]];
    return names;
  };
  const order = { groups: own?.groups ?? [], links: own?.links ?? {} };
  const buttons = (name, index, count, move) =>
    [
      ["moveUp", MdArrowUpward, -1],
      ["moveDown", MdArrowDownward, 1],
    ].map(([label, Icon, by]) => (
      <button
        key={label}
        type="button"
        className="sp-icon-button"
        aria-label={`${text(label)}: ${name}`}
        disabled={index + by < 0 || index + by >= count}
        onClick={(event) => {
          event.preventDefault();
          move(by);
        }}
      >
        <Icon />
      </button>
    ));
  return (
    <>
      <Choice
        label={text("menuOpens")}
        value={appearance.menuOpens}
        options={["drop", "window"].map((id) => [id, text(`menuOpens_${id}`)])}
        onChange={(menuOpens) => set({ menuOpens })}
      />
      <p className="sp-hint">{text("menuSize")}</p>
      <h3>{text("menuOrder")}</h3>
      <p className="sp-hint">{text("menuOrderHint")}</p>
      {groups.map((group, index) => (
        <details key={group.name} className="sp-group sp-menu-group">
          <summary>
            {data.layout[group.name]?.icon && (
              <ResolvedIcon icon={data.layout[group.name].icon} width={22} height={22} alt="" />
            )}
            <span>{group.name}</span>
            {buttons(group.name, index, groups.length, (by) =>
              set({ menuOrder: { ...order, groups: swapped(groups, index, by) } }),
            )}
          </summary>
          <ul className="sp-list">
            {group.bookmarks.map((link, place) => (
              <li key={`${link.name}-${place}`}>
                <div className="sp-list-row">
                  <span className="sp-list-main">{link.name}</span>
                  {buttons(link.name, place, group.bookmarks.length, (by) =>
                    set({
                      menuOrder: {
                        ...order,
                        links: { ...order.links, [group.name]: swapped(group.bookmarks, place, by) },
                      },
                    }),
                  )}
                </div>
              </li>
            ))}
          </ul>
        </details>
      ))}
      <button type="button" className="sp-button" disabled={!own} onClick={() => set({ menuOrder: null })}>
        <MdUndo />
        {text("menuOrderReset")}
      </button>
    </>
  );
}

function Bookmarks() {
  const text = useText();
  const { view, go, data, undo, busy } = useEditor();
  const { active, appearance } = useAppearance();
  if (view.sorting) return <SortForm />;
  const order = displayOrder(data);
  const groups = data.bookmarks
    .filter((group) => group.group)
    .sort((left, right) => order.indexOf(left.name) - order.indexOf(right.name));
  return (
    <>
      {view.sorted && data.lastChange === view.sorted && <p role="status">{text("sortDone")}</p>}
      <div className="sp-row sp-list-tools">
        {groups.length > 0 && (
          <button
            type="button"
            className="sp-button sp-primary"
            onClick={() => go({ page: "bookmark", parent: groups[0].path })}
          >
            <MdAdd />
            {text("addBookmark")}
          </button>
        )}
        {groups.some((group) => group.items.length > 0) && (
          <button type="button" className="sp-button" onClick={() => go({ page: "bookmarks", sorting: true })}>
            {text("sortLinks")}
          </button>
        )}
        <button type="button" className="sp-button" disabled={busy || !data.canUndo} onClick={undo}>
          <MdUndo />
          {text("undo")}
        </button>
      </div>
      <h3>{text("yourGroups")}</h3>
      <Groups kind="bookmarks" page="bookmark" />
      <AddGroup kind="bookmarks" label="addGroup" />
      <h3 className="sp-divided">{text("linksLook")}</h3>
      <LinksLook />
      {active && appearance.bookmarks !== "bottom" && appearance.linksView === "single" && (
        <nav className="sp-links">
          <button type="button" onClick={() => go({ page: "menu", kind: "bookmarks" })}>
            {text("menuSettings")}
            <MdChevronRight aria-hidden="true" />
          </button>
        </nav>
      )}
    </>
  );
}

const maxHosts = 10;

function GlobalChartSettings() {
  const text = useText();
  const { active, appearance, change, save } = useAppearance();
  if (!active) return null;
  return (
    <>
      <h3 className="sp-divided">{text("globalChartView")}</h3>
      <Choice
        label={text("chartView")}
        value={appearance.hostCharts}
        options={[
          ["day", text("lastDay")],
          ["live", text("chartLive")],
        ]}
        onChange={(hostCharts) => {
          change({ hostCharts });
          save();
        }}
      />
      <Select
        label={text("hostsEvery")}
        value={String(appearance.hostsEvery)}
        options={[
          ["0", text("everyUsual")],
          ...Array.from({ length: 10 }, (_, index) => [String(index + 1), `${text("everyWord")} ${index + 1} s`]),
        ]}
        onChange={(value) => {
          change({ hostsEvery: Number(value) });
          save();
        }}
      />
      <p className="sp-hint">{text("hostsEveryHint")}</p>
    </>
  );
}

function HostList() {
  const text = useText();
  const { data, run, go, busy } = useEditor();
  const { active, appearance, change, save } = useAppearance();
  if (!data.hosts.length) {
    return (
      <>
        <p className="sp-hint">{text("metricSources")}</p>
        {data.widgets.some((item) => ["resources", "glances"].includes(item.name)) && (
          <>
            <p className="sp-hint">{text("importHelp")}</p>
            <button type="button" className="sp-button" disabled={busy} onClick={() => run({ action: "importHosts" })}>
              {text("importHosts")}
            </button>
          </>
        )}
        <button type="button" className="sp-button" onClick={() => go({ page: "host" })}>
          <MdAdd />
          {text("addHost")}
        </button>
        <GlobalChartSettings />
      </>
    );
  }
  return (
    <>
      <p className="sp-hint">{text("metricSources")}</p>
      <Entries kind="hosts" items={data.hosts} page="host" />
      {data.hosts.length < maxHosts ? (
        <button type="button" className="sp-button" onClick={() => go({ page: "host" })}>
          <MdAdd />
          {text("addHost")}
        </button>
      ) : (
        <p className="sp-hint">{text("errTooManyHosts")}</p>
      )}
      <GlobalChartSettings />
      {active && appearance.hosts === "panel" && (
        <>
          <Choice
            label={text("diskSpace")}
            value={appearance.diskSpace}
            options={["used", "free"].map((id) => [id, text(`space_${id}`)])}
            onChange={(diskSpace) => {
              change({ diskSpace });
              save();
            }}
          />
        </>
      )}
    </>
  );
}

function CopyBlock({ code }) {
  const text = useText();
  const [copied, setCopied] = useState(false);
  const area = useRef(null);
  return (
    <div className="sp-copy">
      <textarea ref={area} readOnly rows={code.split("\n").length} wrap="off" value={code} aria-label={text("copy")} />
      <button
        type="button"
        className="sp-button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
          } catch {
            // Without https the browser only copies what is selected.
            area.current.select();
            document.execCommand("copy");
          }
          setCopied(true);
        }}
      >
        {text(copied ? "copied" : "copy")}
      </button>
    </div>
  );
}

// Ready lines for the disks typed into the form.
export function beszelLines(disks) {
  const typed = String(disks ?? "")
    .split("\n")
    .map((line) => line.split("=")[0].trim())
    .filter((path) => /^\/[\w./-]+$/.test(path));
  const paths = typed.length ? typed.map((path) => path.replace(/\/+$/, "")) : ["/mnt/disk1", "/mnt/disk2"];
  const name = (path) => path.split("/").pop();
  return {
    own: typed.length > 0,
    docker: paths.map((path) => `- ${path}/.beszel:/extra-filesystems/${name(path)}:ro`).join("\n"),
    folders: `sudo mkdir -p ${paths.map((path) => `${path}/.beszel`).join(" ")}`,
    service: [
      "sudo mkdir -p /etc/systemd/system/beszel-agent.service.d",
      `printf '[Service]\\nEnvironment="EXTRA_FILESYSTEMS=${paths.map((path) => `${path}__${name(path)}`).join(",")}"\\n' | sudo tee /etc/systemd/system/beszel-agent.service.d/disks.conf`,
      "sudo systemctl daemon-reload && sudo systemctl restart beszel-agent",
    ].join("\n"),
  };
}

function BeszelDisks({ disks }) {
  const text = useText();
  const lines = beszelLines(disks);
  return (
    <details className="sp-help">
      <summary>{text("beszelDisks")}</summary>
      <p>{text("beszelDisksHelp")}</p>
      {!lines.own && <p>{text("beszelExample")}</p>}
      <p>{text("beszelDocker")}</p>
      <CopyBlock code={lines.folders} />
      <CopyBlock code={lines.docker} />
      <p>{text("beszelService")}</p>
      <CopyBlock code={lines.service} />
      <a href="https://beszel.dev/guide/additional-disks" target="_blank" rel="noreferrer">
        beszel.dev
      </a>
    </details>
  );
}

function SmartFields({ main, set, name }) {
  const text = useText();
  const beszel = main.type === "beszel";
  const source = beszel ? "beszel" : main.smart;
  const options = beszel
    ? [
        ["", text("smartShow")],
        ["hide", text("status_hide")],
      ]
    : [
        ["", text("status_hide")],
        ["beszel", text("smartBeszel")],
        ["scrutiny", text("smartScrutiny")],
      ];
  return (
    <>
      <Select label={text("smart")} value={main.smart ?? ""} options={options} onChange={set("smart")} />
      {source === "scrutiny" && (
        <Field
          label={text("smartUrl")}
          value={main.smartUrl ?? ""}
          required
          inputMode="url"
          placeholder="http://192.168.1.10:8080"
          onChange={set("smartUrl")}
        />
      )}
      {!beszel && source && (
        <Field
          label={source === "beszel" ? text("system") : `${text("smartHost")} (${text("optional")})`}
          value={main.smartSystem ?? ""}
          placeholder={source === "beszel" ? name : ""}
          onChange={set("smartSystem")}
        />
      )}
      {main.smart !== "hide" && source && (
        <p className="sp-hint">
          {text(source === "beszel" ? "smartHelpBeszel" : "smartHelpScrutiny")}{" "}
          <a
            href={source === "beszel" ? "https://beszel.dev/guide/smart-data" : "https://github.com/AnalogJ/scrutiny"}
            target="_blank"
            rel="noreferrer"
          >
            {text("guide")}
          </a>
        </p>
      )}
    </>
  );
}

function HostForm() {
  const text = useText();
  const { view, run, go, busy } = useEditor();
  const { entry } = view;
  const [name, setName] = useState(entry?.name ?? "");
  const [main, setMain] = useState({ type: "local", ...entry?.main });
  const set = (key) => (value) => setMain({ ...main, [key]: value });
  const remote = main.type !== "local";

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const change = { action: "save", kind: "hosts", path: entry?.path, parent: [], name };
        if (await run({ ...change, entry: { main, extra: entry?.extra ?? "" } })) go({ page: "hosts" });
      }}
    >
      <Field label={text("name")} value={name} required maxLength={120} onChange={setName} />
      <Toggle checked={main.folded === "true"} onChange={(next) => set("folded")(next ? "true" : "")}>
        {text("hostFolded")}
      </Toggle>
      <Select
        label={text("hostType")}
        value={main.type}
        options={[
          ["local", text("hostLocal")],
          ["glances", "Glances"],
          ["beszel", "Beszel"],
        ]}
        onChange={set("type")}
      />
      <p className="sp-hint">
        {text({ local: "helpLocal", glances: "helpGlances", beszel: "helpBeszel" }[main.type] ?? "helpLocal")}{" "}
        <a
          href="https://github.com/spdpcbuild-dev/spdpage/blob/latest/docs/spdpage.md#hosts"
          target="_blank"
          rel="noreferrer"
        >
          {text("guide")}
        </a>
      </p>
      {remote && (
        <>
          <Field
            label={text("href")}
            value={main.url ?? ""}
            required
            inputMode="url"
            placeholder={main.type === "glances" ? "http://192.168.1.11:61208" : "http://192.168.1.10:8090"}
            onChange={set("url")}
          />
          <Field label={text("username")} value={main.username ?? ""} onChange={set("username")} />
          <SecretField label={text("secretField")} value={main.password ?? ""} onChange={set("password")} />
          <Field
            label={`${text("version")} (${text("optional")})`}
            value={main.version ?? ""}
            placeholder={main.type === "glances" ? "4" : "2"}
            inputMode="numeric"
            onChange={set("version")}
          />
        </>
      )}
      {main.type === "beszel" && (
        <Field label={text("system")} value={main.system ?? ""} placeholder={name} onChange={set("system")} />
      )}
      <TextArea label={text("disks")} help={text("disksHelp")} value={main.disks ?? ""} onChange={set("disks")} />
      {main.type === "beszel" && <BeszelDisks disks={main.disks} />}
      <SmartFields main={main} set={set} name={name} />
      <Field
        label={text("warnTemperature")}
        value={main.warnTemperature ?? ""}
        placeholder="90"
        inputMode="numeric"
        onChange={set("warnTemperature")}
      />
      <Field
        label={text("warnDisk")}
        value={main.warnDisk ?? ""}
        placeholder="85"
        inputMode="numeric"
        onChange={set("warnDisk")}
      />
      <SaveRow
        busy={busy}
        onDelete={
          entry &&
          (async () => {
            if (await run({ action: "delete", kind: "hosts", path: entry.path })) go({ page: "hosts" });
          })
        }
      />
    </form>
  );
}

export function FormFields({ fields, values, onChange }) {
  const text = useText();
  return fields.map(({ name, label, options, kind, secret, example }) => {
    const shared = {
      label: say(label, text.language),
      value: values[name] ?? "",
      onChange: (next) => onChange(name, next),
    };
    if (secret) return <SecretField key={name} {...shared} />;
    if (kind === "boolean" && ["", "true", "false", true, false].includes(shared.value))
      return <BooleanField key={name} {...shared} />;
    const choices = kind === "boolean" ? ["true", "false"] : options;
    if (!choices) return <Field key={name} {...shared} placeholder={example} />;
    const known = shared.value === "" || choices.includes(shared.value) ? choices : [...choices, shared.value];
    return (
      <Select
        key={name}
        {...shared}
        options={[["", text("asDefault")], ...known.map((option) => [option, optionName(option, name, text.language)])]}
      />
    );
  });
}

function TownSearch({ onChoose }) {
  const text = useText();
  const id = useId();
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState(null);
  const [state, setState] = useState(null);
  const find = async () => {
    if (query.trim().length < 2) return;
    setState("searchingTown");
    const parameters = new URLSearchParams({ name: query, language: text.language });
    const result = await request(`/api/spdpage/places?${parameters}`).catch(() => ({ ok: false }));
    setPlaces(result.ok ? result.data.places : null);
    if (!result.ok) setState("townFailed");
    else setState(result.data.places.length ? null : "noTown");
  };
  return (
    <div className="sp-help">
      <label htmlFor={id}>{text("town")}</label>
      <div className="sp-row">
        <input
          id={id}
          value={query}
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault(); // looks for the town instead of saving the form
            find();
          }}
        />
        <button type="button" className="sp-button" onClick={find}>
          {text("findTown")}
        </button>
      </div>
      {state && <p role="status">{text(state)}</p>}
      {places?.map((place) => (
        <button
          key={`${place.latitude},${place.longitude}`}
          type="button"
          className="sp-town"
          onClick={() => {
            onChoose(place);
            setPlaces(null);
            setQuery("");
          }}
        >
          <b>{place.name}</b> {place.region}
        </button>
      ))}
      <small>
        {text("townSource")}{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>
        , GeoNames
      </small>
    </div>
  );
}

function linkName({ label, href } = {}) {
  if (label) return label;
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href;
  }
}

// One place of the row under the page name: its widgets in order, with buttons to change the order and the place.
function SideList({ side, items, onMove, onSide }) {
  const text = useText();
  const { go, busy } = useEditor();
  const place = sides.indexOf(side);
  return (
    <section>
      <h3>{text(`side_${side}`)}</h3>
      {items.length === 0 && <p className="sp-hint">{text("empty")}</p>}
      <ul className="sp-list">
        {items.map((item, index) => {
          const buttons = [
            ["sideBefore", MdArrowBack, place > 0, () => onSide(item, sides[place - 1])],
            ["sideAfter", MdArrowForward, place < sides.length - 1, () => onSide(item, sides[place + 1])],
            ["moveUp", MdArrowUpward, index > 0, () => onMove(item, items[index - 1])],
            ["moveDown", MdArrowDownward, index < items.length - 1, () => onMove(items[index + 1], item)],
          ];
          return (
            <li key={item.path[0]}>
              <div className="sp-list-row">
                <button
                  type="button"
                  className="sp-list-main"
                  onClick={() => (item.name === "search" ? toSettings("search") : go({ page: "header", entry: item }))}
                >
                  {item.title}
                </button>
                {buttons.map(([label, Icon, possible, action]) => (
                  <button
                    key={label}
                    type="button"
                    className="sp-icon-button"
                    title={text(label)}
                    aria-label={`${text(label)}: ${item.title}`}
                    disabled={busy || !possible}
                    onClick={action}
                  >
                    <Icon />
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function HeaderList() {
  const text = useText();
  const { data, go, run } = useEditor();
  const { active, appearance, change, save } = useAppearance();
  const all = data.widgets.map((item) => ({
    ...item,
    // A link goes by its own name, or its address when it has none.
    title: (item.name === "logo" && linkName(item.main)) || say(headerForms[item.name]?.title, text.language),
  }));
  // What the hosts panel shows already; these only count in the classic look.
  const covered =
    active && appearance.hosts === "panel" && data.hosts.length > 0
      ? all.filter((item) => ["resources", "glances"].includes(item.name))
      : [];
  const greetings = active ? all.filter((item) => item.name === "greeting") : [];
  const row = all
    .filter((item) => !covered.includes(item) && !greetings.includes(item))
    // Search beside the page name has nothing to do with this row.
    .filter((item) => !active || item.name !== "search" || appearance.searchPlace === "row")
    .map((item) => ({ ...item, title: item.title || item.name }));
  const sideOfItem = (item) => sideOf(item.name, item.side, appearance.headerRow);

  const arrange = (order, changed, side) =>
    run({
      action: "arrange",
      kind: "widgets",
      rows: order.map((index) => (index === changed ? { index, side } : { index })),
    });
  const order = all.map((item) => item.path[0]);
  const setSide = (item, side) => {
    // To the end of its new place
    const [index] = item.path;
    arrange([...order.filter((other) => other !== index), index], index, side);
  };
  const moveBefore = (item, other) => {
    const rest = order.filter((index) => index !== item.path[0]);
    rest.splice(rest.indexOf(other.path[0]), 0, item.path[0]);
    arrange(rest);
  };

  return (
    <>
      <p className="sp-hint">{text(active ? "sidesHelp" : "headerHelp")}</p>
      {active ? (
        sides.map((side) => (
          <SideList
            key={side}
            side={side}
            items={row.filter((item) => sideOfItem(item) === side)}
            onMove={moveBefore}
            onSide={setSide}
          />
        ))
      ) : (
        <Entries kind="widgets" items={row} page="header" />
      )}
      {greetings.length > 0 && (
        <section>
          <h3>{text("besideName")}</h3>
          <Entries kind="widgets" items={greetings} page="header" />
        </section>
      )}
      <button type="button" className="sp-button" onClick={() => go({ page: "header" })}>
        <MdAdd />
        {text("addWidget")}
      </button>
      {covered.length > 0 && (
        <details className="sp-help sp-covered" open>
          <summary>
            {text("coveredWidgets")} ({covered.length})
          </summary>
          <p>{text("coveredHelp")}</p>
          <button type="button" className="sp-button" onClick={() => go({ page: "hosts" })}>
            {text("hostsTitle")}
            <MdChevronRight />
          </button>
          <Entries kind="widgets" items={covered} page="header" />
        </details>
      )}
    </>
  );
}

// The header widgets described in the documentation of Homepage.
const infoPages =
  "datetime glances greeting kubernetes logo longhorn openmeteo openweathermap resources search stocks unifi_controller".split(
    " ",
  );

function HeaderForm() {
  const text = useText();
  const { view, run, go, busy } = useEditor();
  const { active, appearance, change: changeLook, save: saveLook } = useAppearance();
  const { entry } = view;
  const [name, setName] = useState(entry?.name ?? "openmeteo");
  const [main, setMain] = useState(entry?.main ?? headerForms.openmeteo.start);
  const [extra, setExtra] = useState(entry?.extra ?? "");
  const form = headerForms[name];
  const isLink = name === "logo";
  const icons = useIconFinder({
    name: main.label ?? "",
    href: main.href ?? "",
    icon: main.icon,
    setIcon: (icon) => setMain((current) => ({ ...current, icon })),
  });
  const types = Object.entries(headerForms).map(([type, { title }]) => [type, say(title, text.language)]);
  if (!form) types.push([name, name]);
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const change = { action: "save", kind: "widgets", path: entry?.path, parent: [], name };
        const icon = isLink ? main.icon || (await icons.find(false)) || "mdi-link-variant" : undefined;
        const values = isLink ? { ...main, icon } : main;
        if (!(await run({ ...change, entry: { main: values, extra } }))) return;
        // Adding a search field to this row takes it away from beside the page name.
        if (active && name === "search" && !entry && appearance.searchPlace !== "row") {
          changeLook({ searchPlace: "row" });
          saveLook();
        }
        go({ page: "widgets" });
      }}
    >
      <Select
        label={text("type")}
        value={name}
        options={types}
        onChange={(type) => {
          setName(type);
          setMain(type === entry?.name ? entry.main : (headerForms[type]?.start ?? {}));
          setExtra(type === entry?.name ? entry.extra : "");
        }}
      />
      {name === "search" && <ToSettings page="layout" label="searchSize" />}
      {name === "datetime" && <ToSettings page="access" label="clock" />}
      {form?.help && (
        <p className="sp-hint">
          {say(form.help, text.language)}{" "}
          {form.link && (
            <a href={form.link} target="_blank" rel="noreferrer">
              {text("getKey")}
            </a>
          )}
        </p>
      )}
      {name === "resources" && <p className="sp-hint">{text("metricSources")}</p>}
      {form?.places && (
        <TownSearch
          onChoose={(place) =>
            setMain((current) => ({
              ...current,
              label: place.name,
              latitude: place.latitude,
              longitude: place.longitude,
              ...(name === "openmeteo" ? { timezone: place.timezone } : {}),
            }))
          }
        />
      )}
      {form && (
        <div onBlur={isLink ? () => icons.find(false) : undefined}>
          <FormFields
            key={name}
            fields={form.fields.filter(
              (field) => !field.ownControl && !(active && field.name === "format.hour12" && !main["format.hour12"]),
            )}
            values={main}
            onChange={(field, value) => setMain((current) => ({ ...current, [field]: value }))}
          />
        </div>
      )}
      {isLink && (
        <IconField
          value={main.icon ?? ""}
          onChange={icons.choose}
          found={icons.found}
          searching={icons.searching}
          onFind={() => icons.find(true)}
        />
      )}
      <TextArea label={text("more")} rows={form ? 3 : 10} value={extra} onChange={setExtra} />
      <a
        className="sp-docs"
        href={
          infoPages.includes(name)
            ? `https://gethomepage.dev/widgets/info/${name}/`
            : "https://gethomepage.dev/widgets/"
        }
        target="_blank"
        rel="noreferrer"
      >
        {text("docs")}
      </a>
      <SaveRow
        busy={busy}
        onDelete={
          entry &&
          (async () => {
            if (await run({ action: "delete", kind: "widgets", path: entry.path })) go({ page: "widgets" });
          })
        }
      />
    </form>
  );
}

// Some things are set in one place only, in the gear panel; this leads there.
const toSettings = (page) => window.dispatchEvent(new CustomEvent("spdpage-settings", { detail: page }));

function ToSettings({ page, label }) {
  const text = useText();
  const { active } = useAppearance();
  if (!active) return null;
  return (
    <nav className="sp-links">
      <button type="button" onClick={() => toSettings(page)}>
        {text(label)}
        <MdChevronRight aria-hidden="true" />
      </button>
    </nav>
  );
}

const pages = {
  home: ["edit", Home],
  service: [
    "addService",
    () => <EntryForm kind="services" groupLabel="section" fields={["href", "description", "comment"]} />,
  ],
  bookmarks: ["bookmarks", Bookmarks],
  bookmark: [
    "addBookmark",
    () => <EntryForm kind="bookmarks" groupLabel="group" fields={["href", "abbr", "description", "comment"]} />,
  ],
  group: ["editSection", GroupForm],
  hosts: ["hostsTitle", HostList],
  host: ["addHost", HostForm],
  menu: ["menuSettings", MenuSettings],
  widgets: ["headerWidgets", HeaderList],
  header: ["addWidget", HeaderForm],
};

export default function EditorPanel() {
  const text = useText();
  const { view, data, error, access, editing, go, load, close, stop, open } = useEditor();
  const { appearance } = useAppearance();
  const panel = useRef(null);
  const [title, Page] = pages[view.page];
  const place = useMovePanel(panel, open);
  // The arrow leaves a list at once; the back button folds its open section first.
  const up = upFrom({ ...view, group: undefined }, data);
  const leave = () => {
    const next = upFrom(view, data);
    if (!open) stop();
    else if (next) go(next);
    else close();
  };
  useBack((editing ? 1 : 0) + (open ? depthOf(view, data) : 0), leave);

  const seen = useRef(null);
  useEffect(() => {
    const section = panel.current?.querySelector("details.sp-group[open] > summary");
    const folding = open && seen.current === view.page && !view.item && !view.focusGroup;
    seen.current = open ? view.page : null;
    if (folding) {
      // Only a section was unfolded or folded, so the list stays where it is.
      section?.scrollIntoView?.({ block: "nearest" });
      return;
    }
    if (open && !view.focusGroup) panel.current?.focus();
    panel.current?.scrollTo?.(0, 0);
    panel.current?.querySelector(".sp-panel-scroll")?.scrollTo?.(0, 0);
    const left = panel.current?.querySelector("[data-left]");
    if (left) left.scrollIntoView?.({ block: "center" });
    else section?.scrollIntoView?.({ block: "nearest" });
    if (view.focusGroup) panel.current?.querySelector("[data-focus-group]")?.focus();
  }, [open, view]);

  // Escape also works after a pressed button was switched off and the focus went back to the page.
  useEffect(() => {
    if (!open) return undefined;
    const escape = (event) => event.key === "Escape" && close();
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open, close]);

  // After the password is accepted the list has to be fetched.
  useEffect(() => {
    if (access === "open" && !data) load();
  }, [access, data, load]);

  if (!open || !appearance) return null;
  return createPortal(
    <aside
      className="sp-panel sp-editor"
      data-page={view.page}
      {...place.look}
      role="dialog"
      aria-label={text(view.bookmarkOnly ? "editBookmarks" : "edit")}
      tabIndex={-1}
      ref={panel}
      onKeyDown={(event) => {
        event.stopPropagation(); // typing here must not open the quick search
        if (event.key === "Escape") close();
      }}
    >
      <div className="sp-panel-head sp-grip" title={text("movePanel")} onPointerDown={place.onPointerDown}>
        {view.page !== "home" && (
          <button
            type="button"
            className="sp-button sp-square"
            aria-label={text("back")}
            onClick={() => (up ? go(up) : close())}
          >
            <MdArrowBack />
          </button>
        )}
        <h2>{view.entry?.title || (view.entry?.name ?? text(view.sorting ? "sortLinks" : title))}</h2>
        {place.floating && (
          <button type="button" className="sp-button sp-square" aria-label={text("dockPanel")} onClick={place.dock}>
            <MdOutlineViewSidebar />
          </button>
        )}
        <button type="button" className="sp-button sp-square" aria-label={text("close")} onClick={close}>
          <MdClose />
        </button>
      </div>
      <div className="sp-panel-scroll">
        {error && (
          <p role="alert" className="sp-alert">
            {text(error.key)} {error.code === "yaml" && error.detail}
          </p>
        )}
        {(access === "setup" || access === "locked") && <Access />}
        {access === "open" && data && (
          <Page key={`${view.page}-${view.entry?.path?.join(".") ?? view.entry?.slug ?? ""}`} />
        )}
        {view.page === "home" && (
          <button type="button" className="sp-button sp-done" onClick={stop}>
            {text("editDone")}
          </button>
        )}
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
