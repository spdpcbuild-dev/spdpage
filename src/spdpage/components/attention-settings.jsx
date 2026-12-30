import { useState } from "react";

import { request, useAppearance } from "../context";
import { attentionKinds, newsKinds } from "../defaults";
import useText from "../text";

import { Card, Segments } from "./cards";
import Toggle from "./toggle";

const groups = [
  ["attentionApps", ["apps", "widgets", "downloads", "requests"]],
  ["hostsTitle", ["offline", "cpu", "ram", "temperature", "disk", "smart"]],
];

// One time for the notifications on the page and outside it. It is kept with the latter, on the server.
function Delay() {
  const text = useText();
  const { alertMinutes, setAlertMinutes } = useAppearance();
  const [value, setValue] = useState(String(alertMinutes));
  const [before, setBefore] = useState(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const valid = /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 60;
  const changed = value !== String(alertMinutes);
  const put = async (minutes) => {
    setBusy(true);
    setProblem(null);
    try {
      const result = await request("/api/spdpage/alerts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ minutes }),
      });
      if (!result.ok) throw new Error("save");
      setAlertMinutes(result.data.settings.minutes);
      setValue(String(result.data.settings.minutes));
      return true;
    } catch {
      setProblem("errWrite");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const form = {
    changed,
    busy: busy || (changed && !valid),
    undoable: changed || before !== null,
    save: async () => (await put(Number(value))) && setBefore(alertMinutes),
    undo: async () => {
      if (changed) return setValue(String(alertMinutes));
      return (await put(before)) && setBefore(null);
    },
  };
  return (
    <Card label={text("alertMinutes")} hint={text("alertMinutesHelp")} form={form}>
      <label className="sp-minutes">
        <input
          type="number"
          inputMode="numeric"
          min="1"
          max="60"
          aria-label={text("alertMinutes")}
          aria-invalid={!valid}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <span>min</span>
      </label>
      {problem && <p role="alert">{text(problem)}</p>}
    </Card>
  );
}

// The mark "Needs attention" beside the page name, set together with the notifications. The classic view does not have it.
export default function AttentionSettings() {
  const text = useText();
  const { appearance, change } = useAppearance();
  if (appearance.theme === "classic") return <Delay />;
  const { attention, attentionAbout: chosen, news, newsAbout, updates } = appearance;
  const showHide = ["show", "hide"].map((id) => [id, text(`attention_${id}`)]);
  const toggle = (kind, next) =>
    change({ attentionAbout: attentionKinds.filter((id) => (id === kind ? next : chosen.includes(id))) });
  return (
    <>
      <Delay />
      <Card label={text("attention")} sets={["attention"]} hint={text("attentionHint")}>
        <Segments value={attention} options={showHide} onChange={(next) => change({ attention: next })} />
      </Card>
      {attention === "show" && (
        <>
          <Card label={text("attentionAbout")} sets={["attentionAbout"]} wide>
            {groups.map(([title, kinds]) => (
              <div key={title} className="sp-watched" role="group" aria-label={text(title)}>
                <h4>{text(title)}</h4>
                {kinds.map((kind) => (
                  <Toggle key={kind} checked={chosen.includes(kind)} onChange={(next) => toggle(kind, next)}>
                    {text(title === "hostsTitle" ? `alertOn_${kind}` : `about_${kind}`)}
                  </Toggle>
                ))}
              </div>
            ))}
          </Card>
        </>
      )}
      <Card label={text("news")} sets={["news"]} hint={text("newsHint")}>
        <Segments value={news} options={showHide} onChange={(next) => change({ news: next })} />
      </Card>
      {news === "show" && (
        <Card label={text("newsAbout")} sets={["newsAbout"]} wide>
          <div className="sp-watched">
            {newsKinds.map((kind) => (
              <Toggle
                key={kind}
                checked={newsAbout.includes(kind)}
                onChange={(next) =>
                  change({ newsAbout: newsKinds.filter((id) => (id === kind ? next : newsAbout.includes(id))) })
                }
              >
                {text(`newsAbout_${kind}`)}
              </Toggle>
            ))}
          </div>
        </Card>
      )}
      <Card label={text("updates")} sets={["updates"]} hint={text("updatesHint")}>
        <Segments value={updates} options={showHide} onChange={(next) => change({ updates: next })} />
      </Card>
    </>
  );
}
