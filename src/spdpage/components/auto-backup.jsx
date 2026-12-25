import { useEffect, useState } from "react";
import { MdDelete, MdDownload, MdRestore } from "react-icons/md";

import useClock from "../clock";
import { request } from "../context";
import useText from "../text";

import { Choice, Field, Select } from "./fields";
import { size } from "./hosts";

const url = "/api/spdpage/auto-backup";
const SAVED = "__saved__";
const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const plain = ({ on, every, weekday, hour, keep, password }) =>
  JSON.stringify([on, every, Number(weekday), Number(hour), Number(keep), password]);

export default function AutoBackup({ onSave, onRestore }) {
  const text = useText();
  const hours = useClock();
  const [data, setData] = useState(null);
  const [settings, setSettings] = useState(null);
  const [before, setBefore] = useState(null); // the settings replaced by the last saving
  const [message, setMessage] = useState(null);
  const [asked, setAsked] = useState(null);
  const [busy, setBusy] = useState(false);

  const take = (result) => {
    setData(result.data);
    setSettings(result.data.settings);
  };

  useEffect(() => {
    let live = true;
    request(url)
      .then((result) => live && result.ok && take(result))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (!settings) return null;

  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const set = (values) => {
    setMessage(null);
    setSettings((current) => ({ ...current, ...values }));
  };
  const call = async (address, options, done) => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await request(address, options);
      if (result.ok) {
        take(result);
        setMessage(done);
        setBusy(false);
        return true;
      }
      setMessage(result.data?.error === "short" ? "short" : "errWrite");
    } catch {
      setMessage("offline");
    }
    setBusy(false);
    return false;
  };
  const changed = plain(settings) !== plain(data.settings);
  const store = async (next, previous) => {
    if (await call(url, json("PUT", { ...next, zone }), "autoBackupSaved")) setBefore(previous);
  };
  const fetchFile = async (name) => {
    try {
      const response = await fetch(`${url}?file=${encodeURIComponent(name)}`, { headers: { "X-SPDpage": "1" } });
      if (response.ok) return await response.blob();
    } catch {
      // told below
    }
    setMessage("offline");
    return null;
  };

  const weekdays = [1, 2, 3, 4, 5, 6, 0].map((day) => [
    String(day),
    new Date(Date.UTC(2026, 0, 4 + day)).toLocaleDateString(text.language, { weekday: "long", timeZone: "UTC" }),
  ]);
  const total = data.files.reduce((sum, file) => sum + file.size, 0);

  return (
    <>
      <h3>{text("autoBackup")}</h3>
      <p className="sp-hint">{text("autoBackupHelp")}</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          // A replaced password is not known here, so it cannot be brought back.
          store(settings, settings.password === data.settings.password ? data.settings : null);
        }}
      >
        <label className="sp-check">
          <input type="checkbox" checked={settings.on} onChange={({ target }) => set({ on: target.checked })} />
          {text("autoBackupOn")}
        </label>
        {settings.on && (
          <>
            <Choice
              label={text("autoBackupEvery")}
              value={settings.every}
              options={[
                ["day", text("everyDay")],
                ["week", text("everyWeek")],
              ]}
              onChange={(every) => set({ every })}
            />
            {settings.every === "week" && (
              <Select
                label={text("weekday")}
                value={String(settings.weekday)}
                options={weekdays}
                onChange={(weekday) => set({ weekday })}
              />
            )}
            <Select
              label={`${text("hour")} (${zone})`}
              value={String(settings.hour)}
              options={Array.from({ length: 24 }, (_, hour) => [String(hour), `${String(hour).padStart(2, "0")}:00`])}
              onChange={(hour) => set({ hour })}
            />
            <Field
              label={text("keepBackups")}
              help={text("keepBackupsHelp")}
              type="number"
              min="1"
              max="90"
              value={settings.keep}
              onChange={(keep) => set({ keep })}
            />
            <Field
              label={`${text("backupPasswordLabel")} (${text("optional")})`}
              help={text("autoBackupPasswordHelp")}
              type="password"
              autoComplete="new-password"
              value={settings.password === SAVED ? "" : settings.password}
              placeholder={settings.password === SAVED ? text("secretSaved") : undefined}
              onChange={(password) => set({ password })}
            />
          </>
        )}
        <div className="sp-row">
          {changed && (
            <button type="submit" className="sp-button sp-primary" disabled={busy}>
              {text("save")}
            </button>
          )}
          {(changed || before) && (
            <button
              type="button"
              className="sp-button"
              disabled={busy}
              onClick={() => (changed ? set(data.settings) : store(before, null))}
            >
              {text("discard")}
            </button>
          )}
          <button
            type="button"
            className="sp-button"
            disabled={busy}
            onClick={() => call(url, { method: "POST" }, "backupMade")}
          >
            {text("backupNow")}
          </button>
        </div>
        <p role="status" className="sp-hint">
          {message && text(message)}
        </p>
      </form>
      {data.files.length > 0 && (
        <>
          <p className="sp-hint">
            {text("backupsKept")} {data.files.length}, {size(total, text.language)}
          </p>
          <ul className="sp-backups">
            {data.files.map(({ name, size: bytes, time }) => (
              <li key={name}>
                <span>
                  {new Date(time).toLocaleString(text.language, { dateStyle: "medium", timeStyle: "short", ...hours })}
                  <small>{size(bytes, text.language)}</small>
                </span>
                <button
                  type="button"
                  className="sp-button sp-square"
                  aria-label={`${text("download")}: ${name}`}
                  onClick={async () => {
                    const blob = await fetchFile(name);
                    if (blob) onSave(blob, name);
                  }}
                >
                  <MdDownload />
                </button>
                <button
                  type="button"
                  className="sp-button sp-square"
                  aria-label={`${text("restoreNow")}: ${name}`}
                  onClick={async () => {
                    const blob = await fetchFile(name);
                    if (blob) onRestore(new File([blob], name, { type: "application/zip" }));
                  }}
                >
                  <MdRestore />
                </button>
                <button
                  type="button"
                  className={`sp-button ${asked === name ? "" : "sp-square"}`}
                  aria-label={`${text("delete")}: ${name}`}
                  disabled={busy}
                  onClick={() => {
                    if (asked !== name) setAsked(name);
                    else call(`${url}?file=${encodeURIComponent(name)}`, { method: "DELETE" }, null);
                  }}
                >
                  {asked === name ? text("confirmDelete") : <MdDelete />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
