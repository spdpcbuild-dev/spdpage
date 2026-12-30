import { useAppearance } from "../context";
import { attentionKinds, attentionTimes } from "../defaults";
import useText from "../text";

import { Card, Pick, Segments } from "./cards";
import Toggle from "./toggle";

const groups = [
  ["attentionApps", ["apps", "widgets", "downloads", "requests"]],
  ["hostsTitle", ["offline", "cpu", "ram", "temperature", "disk", "smart"]],
];

// The mark "Needs attention" beside the page name, set together with the notifications. The classic view does not have it.
export default function AttentionSettings() {
  const text = useText();
  const { appearance, change } = useAppearance();
  if (appearance.theme === "classic") return null;
  const { attention, attentionAbout: chosen, attentionAfter: after } = appearance;
  const toggle = (kind, next) =>
    change({ attentionAbout: attentionKinds.filter((id) => (id === kind ? next : chosen.includes(id))) });
  return (
    <>
      <Card label={text("attention")} sets={["attention"]} hint={text("attentionHint")}>
        <Segments
          value={attention}
          options={["show", "hide"].map((id) => [id, text(`attention_${id}`)])}
          onChange={(next) => change({ attention: next })}
        />
      </Card>
      {attention === "show" && (
        <>
          <Card label={text("attentionAfter")} sets={["attentionAfter"]} hint={text("attentionAfterHint")}>
            <Pick
              label={text("attentionAfter")}
              value={String(after)}
              options={attentionTimes.map((time) => [String(time), time < 60 ? `${time} min` : `${time / 60} h`])}
              onChange={(next) => change({ attentionAfter: Number(next) })}
            />
          </Card>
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
    </>
  );
}
