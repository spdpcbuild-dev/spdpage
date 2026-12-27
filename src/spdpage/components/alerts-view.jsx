import { useEffect, useState } from "react";

import { discoveryEvents, hostEvents, thresholds } from "../alert-events";
import { request } from "../context";
import useText from "../text";

import { Field, SaveRow } from "./fields";
import Toggle from "./toggle";

const url = "/api/spdpage/alerts";
const SAVED = "__saved__";
const channels = [
  { id: "ntfy", name: "ntfy", link: "https://docs.ntfy.sh/", fields: ["url", "topic", "token"], optional: "token" },
  {
    id: "discord",
    name: "Discord",
    link: "https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks",
    fields: ["url"],
  },
  { id: "telegram", name: "Telegram", link: "https://core.telegram.org/bots/tutorial", fields: ["token", "chat"] },
];
const hidden = { ntfy: ["token"], discord: ["url"], telegram: ["token"] };
const examples = {
  "ntfy.url": "https://ntfy.sh",
  "ntfy.topic": "my-homelab-7f3k",
  "discord.url": "https://discord.com/api/webhooks/…",
  "telegram.token": "123456789:AA…",
  "telegram.chat": "123456789",
};
const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export default function AlertsView() {
  const text = useText();
  const [settings, setSettings] = useState(null);
  const [status, setStatus] = useState(null);
  const [message, setMessage] = useState(null);
  const [tested, setTested] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    request(url)
      .then((result) => {
        if (!live) return;
        if (!result.ok) throw new Error("load");
        setSettings(result.data.settings);
        setStatus(result.data.status);
      })
      .catch(() => live && setMessage("offline"));
    return () => {
      live = false;
    };
  }, []);

  if (!settings) return message && <p role="alert">{text(message)}</p>;

  const set = (channel, key, value) => {
    setMessage(null);
    setSettings((current) => ({ ...current, [channel]: { ...current[channel], [key]: value } }));
  };
  // "alertField" comes with the name of the field that is wrong, such as "ntfy.topic".
  const problem = (result) => {
    if (result.data?.error !== "alertField") return text("errWrite");
    const [channel, key] = result.data.detail.split(".");
    return `${text("alertField")} ${channels.find(({ id }) => id === channel).name}, ${text(`alert_${key}`)}.`;
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await request(url, json("PUT", settings));
      if (result.ok) {
        setSettings(result.data.settings);
        setMessage("alertsSaved");
      } else setMessage(problem(result));
    } catch {
      setMessage("offline");
    }
    setBusy(false);
  };

  const test = async (channel) => {
    setTested({ [channel]: text("alertSending") });
    try {
      const result = await request(url, json("POST", { channel, settings }));
      const answer = !result.ok
        ? problem(result)
        : result.data.problem
          ? `${text("alertFailed")} ${result.data.problem}`
          : text("alertSent");
      setTested({ [channel]: answer });
    } catch {
      setTested({ [channel]: text("offline") });
    }
  };

  const switchEvent = (event) => (
    <Toggle
      key={event}
      checked={settings.events[event]}
      disabled={busy}
      onChange={(next) => set("events", event, next)}
    >
      {text(`alertOn_${event}`)}
    </Toggle>
  );
  return (
    <form onSubmit={save}>
      <p className="sp-hint">{text("alertsHelp")}</p>
      {status?.active.length > 0 && (
        <div className="sp-help">
          <b>{text("alertsNow")}</b>
          {status.active.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      <h3>{text("alertsWhen")}</h3>
      <p className="sp-hint">
        {text("metricSources")} {text("alertSources")}
      </p>
      {hostEvents.map((event) => (
        <div key={event}>
          {switchEvent(event)}
          {event in thresholds && settings.events[event] && (
            <Field
              label={text(`alertLimit_${event}`)}
              type="number"
              min="1"
              max="100"
              required
              value={settings.thresholds[event]}
              onChange={(value) => set("thresholds", event, value)}
            />
          )}
        </div>
      ))}
      <Field
        label={text("alertMinutes")}
        help={text("alertMinutesHelp")}
        type="number"
        min="1"
        max="60"
        value={settings.minutes}
        onChange={(minutes) => setSettings({ ...settings, minutes })}
      />
      <h3>{text("discovery")}</h3>
      <p className="sp-hint">{text("alertDiscoveryHelp")}</p>
      {discoveryEvents.map(switchEvent)}
      <h3>{text("alertsWhere")}</h3>
      {channels.map(({ id, name, link, fields, optional }) => (
        <fieldset key={id} className="sp-channel">
          <Toggle checked={settings[id].on} disabled={busy} onChange={(next) => set(id, "on", next)}>
            <b>{name}</b>
          </Toggle>
          {settings[id].on && (
            <>
              <p className="sp-hint">
                {text(`alertHelp_${id}`)}{" "}
                <a href={link} target="_blank" rel="noreferrer">
                  {text("guide")}
                </a>
              </p>
              {fields.map((key) => {
                const value = settings[id][key];
                const secret = hidden[id].includes(key);
                return (
                  <Field
                    key={key}
                    label={`${text(`alert_${key}`)}${optional === key ? ` (${text("optional")})` : ""}`}
                    type={secret ? "password" : "text"}
                    autoComplete={secret ? "new-password" : "off"}
                    value={value === SAVED ? "" : value}
                    placeholder={value === SAVED ? text("secretSaved") : examples[`${id}.${key}`]}
                    onChange={(next) => set(id, key, next)}
                  />
                );
              })}
              <button type="button" className="sp-button" onClick={() => test(id)}>
                {text("alertTest")}
              </button>
              <p role="status" className="sp-hint">
                {tested[id] ?? (status?.problem[id] && `${text("alertFailed")} ${status.problem[id]}`)}
              </p>
            </>
          )}
        </fieldset>
      ))}
      {message && (
        <p role="status" className="sp-hint">
          {text(message)}
        </p>
      )}
      <SaveRow busy={busy} />
    </form>
  );
}
