import { useAppearance } from "../context";
import { attentionKinds } from "../defaults";
import useText from "../text";

import { Card, Segments } from "./cards";
import Toggle from "./toggle";

// The mark "Needs attention" beside the page name, set together with the notifications. The classic view does not have it.
export default function AttentionSettings() {
  const text = useText();
  const { appearance, change } = useAppearance();
  if (appearance.theme === "classic") return null;
  const { attention, attentionAbout: chosen } = appearance;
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
        <Card label={text("attentionAbout")} sets={["attentionAbout"]} wide>
          {attentionKinds.map((kind) => (
            <Toggle
              key={kind}
              checked={chosen.includes(kind)}
              onChange={(next) =>
                change({
                  attentionAbout: attentionKinds.filter((id) => (id === kind ? next : chosen.includes(id))),
                })
              }
            >
              {text(`about_${kind}`)}
            </Toggle>
          ))}
        </Card>
      )}
    </>
  );
}
