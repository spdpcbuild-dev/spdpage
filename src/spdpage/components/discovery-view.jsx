import { useEffect, useRef, useState } from "react";
import { MdArrowBack, MdBookmarkAdd, MdWidgets } from "react-icons/md";

import { request } from "../context";
import { useEditor } from "../editor-context";
import useText from "../text";
import widgetOptions from "../widget-options.json";

import { BooleanField, Field, Select } from "./fields";
import useMovePanel from "./move-panel";
import Toggle from "./toggle";

const url = "/api/spdpage/discovery";
export const discoveryPendingKey = [url, "pending-count"];

export const pendingCount = (data) =>
  (data.pending?.length ?? 0) +
  (data.widgetProposals ?? (data.notices ?? []).filter(({ proposal }) => Boolean(proposal))).length;

export async function readPendingCount() {
  const result = await request(url);
  if (!result.ok) throw new Error("load");
  return pendingCount(result.data);
}

function ActionSection({ title, count, icon: Icon, children }) {
  return (
    <section className="sp-discovery-action-section" aria-label={title}>
      <h3>
        <Icon aria-hidden="true" />
        <span>{title}</span>
        <b className="sp-discovery-count">{count}</b>
      </h3>
      {children}
    </section>
  );
}
const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

function WidgetProposal({ proposal, group, groups, run, busy }) {
  const text = useText();
  const [section, setSection] = useState(group || "");
  const [selection, setSelection] = useState(groups.includes(group) ? group : "");
  const [values, setValues] = useState({});
  const fields = widgetOptions[proposal.type]?.options ?? [];
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run({ action: "addWidget", group: section, values, expectedUrl: proposal.url });
      }}
    >
      <p>
        {widgetOptions[proposal.type]?.title ?? proposal.type} · {proposal.url}
      </p>
      <Select
        label={text("group")}
        value={selection}
        options={[["", text("discoveryNewGroup")], ...groups.map((name) => [name, name])]}
        onChange={(value) => {
          setSelection(value);
          setSection(value);
        }}
      />
      {!selection && (
        <Field label={text("discoveryNewGroup")} value={section} required maxLength={120} onChange={setSection} />
      )}
      {fields
        .filter(({ name }) => name !== "url")
        .map(({ name, secret, optional, example, kind }) =>
          kind === "boolean" && !secret ? (
            <BooleanField
              key={name}
              label={text(name)}
              value={values[name] ?? ""}
              onChange={(value) => setValues((before) => ({ ...before, [name]: value }))}
            />
          ) : (
            <Field
              key={name}
              label={text(name)}
              value={values[name] ?? ""}
              type={secret ? "password" : "text"}
              required={!optional}
              placeholder={example}
              onChange={(value) => setValues((before) => ({ ...before, [name]: value }))}
            />
          ),
        )}
      <div className="sp-row">
        <button type="submit" className="sp-button" disabled={busy}>
          {text("discoveryAddWidget")}
        </button>
        <button type="button" className="sp-button" disabled={busy} onClick={() => run({ action: "rejectWidget" })}>
          {text("reject")}
        </button>
      </div>
    </form>
  );
}

export default function DiscoveryView({ onPending }) {
  const text = useText();
  const editor = useEditor();
  const [settings, setSettings] = useState(null);
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    request(url)
      .then((result) => {
        if (!alive) return;
        if (!result.ok) throw new Error("load");
        setInfo(result.data);
        setSettings(result.data.settings);
      })
      .catch(() => alive && setMessage("offline"));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (info) onPending?.(pendingCount(info));
  }, [info, onPending]);

  const run = async (method, body) => {
    setBusy(true);
    setMessage("");
    try {
      const response = await request(url, json(method, { ...body, revision: info?.revision }));
      if (!response.ok) {
        setMessage(response.data?.error === "changed" ? "errChanged" : "errWrite");
        if (response.status === 401) await editor.load();
      } else {
        setInfo(response.data);
        setSettings(response.data.settings);
        if (method === "POST") {
          await editor.refreshPage?.();
          await editor.load();
        }
      }
    } catch {
      setMessage("offline");
    } finally {
      setBusy(false);
    }
  };

  if (!settings || !info) return message ? <p role="alert">{text(message)}</p> : null;
  const set = (key) => (value) => setSettings((before) => ({ ...before, [key]: value }));
  const check = (key) => (
    <Toggle
      key={key}
      checked={settings[key]}
      aria-describedby={key === "enabled" && !info.configured ? "sp-discovery-source" : undefined}
      disabled={busy || (key === "enabled" && !info.configured && !settings.enabled)}
      onChange={set(key)}
    >
      {text(`discovery_${key}`)}
    </Toggle>
  );
  const field = (key, min, max) => (
    <Field
      key={key}
      label={text(`discovery_${key}`)}
      value={String(settings[key])}
      type="number"
      min={min}
      max={max}
      onChange={(value) => set(key)(Number(value))}
    />
  );
  const action = (body) => run("POST", body);
  const summary = ({ at, status, found, partial, hostOffline }) =>
    [
      new Date(at).toLocaleString(text.language),
      text(`discovery_${status}`),
      found,
      partial && text("discoveryPartial"),
      hostOffline && text("discoveryHostOffline"),
    ]
      .filter((part) => part || part === 0)
      .join(" · ");
  return (
    <>
      {!info.configured && (
        <p className="sp-alert" id="sp-discovery-source">
          {text("discoveryNoSource")}
        </p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          run("PUT", settings);
        }}
      >
        {check("enabled")}
        {field("minutes", 1, 1440)}
        {check("bookmarks")}
        {field("addHours", 0, 72)}
        <Field label={text("discovery_group")} value={settings.group} maxLength={120} onChange={set("group")} />
        <Select
          label={text("widget")}
          value={settings.widgets}
          options={["off", "suggest", "auto"].map((id) => [id, text(`discovery_${id}`)])}
          onChange={set("widgets")}
        />
        <Field
          label={text("discovery_widgetGroup")}
          value={settings.widgetGroup}
          maxLength={120}
          onChange={set("widgetGroup")}
        />
        <Field
          label={text("discoveryNotifyUrl")}
          help={text("discoveryNotifyUrlHelp")}
          value={settings.notifyUrl}
          type="url"
          maxLength={500}
          onChange={set("notifyUrl")}
        />
        {check("cleanup")}
        {field("cleanupHours", 1, 168)}
        {settings.cleanup && check("cleanupUnreachable")}
        <button type="submit" className="sp-button sp-primary" disabled={busy}>
          {text("save")}
        </button>
      </form>
      {message && <p role="alert">{text(message)}</p>}
      <div className="sp-row">
        <button
          type="button"
          className="sp-button"
          disabled={busy || !info.configured || !info.settings.enabled}
          onClick={() => action({ action: "scan" })}
        >
          {text("discoveryScan")}
        </button>
        <button type="button" className="sp-button" disabled={busy} onClick={() => action({ action: "undoComments" })}>
          {text("discoveryUndoComments")}
        </button>
      </div>
      {info.last && (
        <p role="status" className={info.last.status === "ok" ? undefined : "sp-alert"}>
          {summary(info.last)}
        </p>
      )}
      {info.notices.length > 0 && <h3>{text("alerts")}</h3>}
      {info.notices.map(({ id, name, group, url: bookmarkUrl }) => (
        <div className="sp-help" key={id}>
          <b>
            {text("discoveryAdded")}: {name} · {group}
          </b>
          {bookmarkUrl && (
            <div className="sp-row">
              <button type="button" className="sp-button" onClick={() => editor.openBookmark(group, name, bookmarkUrl)}>
                {text("edit")}
              </button>
              <button
                type="button"
                className="sp-button"
                onClick={() => editor.openBookmark(group, name, bookmarkUrl, true)}
              >
                {text("discoveryChangeGroup")}
              </button>
            </div>
          )}
        </div>
      ))}
      {info.archive.length > 0 && <h3>{text("discoveryArchive")}</h3>}
      {info.archive.map(({ id, name, archivedAt }) => (
        <div className="sp-row" key={id}>
          <span>
            {name} · {new Date(archivedAt).toLocaleDateString(text.language)}
          </span>
          <button type="button" className="sp-button" disabled={busy} onClick={() => action({ action: "restore", id })}>
            {text("discoveryRestore")}
          </button>
        </div>
      ))}
      {info.history.length > 0 && (
        <details>
          <summary>{text("discoveryHistory")}</summary>
          {info.history.map((item, index) => (
            <p key={`${item.at}-${index}`}>{summary(item)}</p>
          ))}
        </details>
      )}
    </>
  );
}

// A separate window, not a second settings page. Only this panel owns its geometry.
export function DiscoveryProposalWindow({ onClose, onPending }) {
  const text = useText();
  const editor = useEditor();
  const { load } = editor;
  const panel = useRef(null);
  const place = useMovePanel(panel, true, "spdpage-proposals");
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    panel.current?.focus();
  }, []);
  useEffect(() => {
    if (busy) return undefined;
    let alive = true;
    const refresh = async () => {
      try {
        const result = await request(url);
        if (result.status === 401) {
          if (alive) setInfo(null);
          await load?.();
          return;
        }
        if (!result.ok) throw new Error("load");
        if (alive) {
          setInfo(result.data);
          setMessage((previous) => (previous === "offline" ? "" : previous));
        }
      } catch {
        if (alive) setMessage("offline");
      }
    };
    void refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [busy, load]);
  useEffect(() => {
    if (info) onPending?.(pendingCount(info));
  }, [info, onPending]);

  const action = async (body) => {
    if (busy || !info) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await request(url, json("POST", { ...body, revision: info.revision }));
      if (!response.ok) {
        setMessage(response.data?.error === "changed" ? "errChanged" : "errWrite");
        if (response.status === 401) {
          setInfo(null);
          await load?.();
        }
      } else {
        setInfo(response.data);
        await editor.refreshPage?.();
        await editor.load();
      }
    } catch {
      setMessage("offline");
    } finally {
      setBusy(false);
    }
  };
  const pending = info?.pending ?? [];
  const widgets = info?.widgetProposals ?? (info?.notices ?? []).filter(({ proposal }) => proposal);
  const groups = (editor.data?.services ?? []).filter(({ group }) => group).map(({ name }) => name);
  return (
    <aside
      className="sp-panel sp-discovery-proposals"
      {...place.look}
      role="dialog"
      aria-label={text("discoveryProposals")}
      aria-busy={busy || (!info && !message)}
      tabIndex={-1}
      ref={panel}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="sp-panel-head sp-grip" title={text("movePanel")} onPointerDown={place.onPointerDown}>
        <button type="button" className="sp-button sp-square" aria-label={text("back")} onClick={onClose}>
          <MdArrowBack aria-hidden="true" />
        </button>
        <h2>{text("discoveryProposals")}</h2>
      </div>
      <div className="sp-panel-scroll">
        {message && (
          <p role="alert" className="sp-alert">
            {text(message)}
          </p>
        )}
        {!info && !message && <p role="status">{text("discoveryLoading")}</p>}
        {info && (
          <div className="sp-discovery-columns">
            <div className="sp-discovery-column">
              <ActionSection title={text("discoveryBookmarkProposals")} count={pending.length} icon={MdBookmarkAdd}>
                {!pending.length && <p className="sp-hint">{text("discoveryNoProposals")}</p>}
                {pending.some(({ baseline }) => baseline) && (
                  <button
                    type="button"
                    className="sp-button sp-primary"
                    disabled={busy || info.configured === false || info.settings?.enabled === false}
                    onClick={() => action({ action: "addAll" })}
                  >
                    {text("discoveryAddAll")}
                  </button>
                )}
                {pending.map(({ id, dns, address, metadata, available }) => (
                  <div className="sp-discovery-action-row" key={id}>
                    <div>
                      <b>{dns}</b>
                      <small>
                        {address ?? text("none")}
                        {metadata &&
                          ` · ${[metadata.host, metadata.stack, metadata.container].filter(Boolean).join(" / ")}`}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="sp-button"
                      disabled={
                        busy ||
                        info.configured === false ||
                        info.settings?.enabled === false ||
                        (!available && Boolean(address))
                      }
                      onClick={() => action({ action: "add", id })}
                    >
                      {text("discoveryAdd")}
                    </button>
                  </div>
                ))}
              </ActionSection>
            </div>
            <div className="sp-discovery-column">
              <ActionSection title={text("discoveryWidgetProposals")} count={widgets.length} icon={MdWidgets}>
                {!widgets.length && <p className="sp-hint">{text("discoveryNoProposals")}</p>}
                {widgets.map(({ id, name, proposal }) => (
                  <div className="sp-discovery-widget-proposal" key={id}>
                    <h4>{name}</h4>
                    <WidgetProposal
                      key={proposal.url}
                      proposal={proposal}
                      group={info.settings.widgetGroup}
                      groups={groups}
                      busy={busy}
                      run={(body) => action({ ...body, id })}
                    />
                  </div>
                ))}
              </ActionSection>
            </div>
          </div>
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
    </aside>
  );
}
