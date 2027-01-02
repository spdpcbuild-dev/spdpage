import Block from "components/services/widget/block";
import { useTranslation } from "next-i18next/pages";

import useText from "../text";

import { knowledgeLabel, knowledgeSelected } from "./knowledge-settings";
import { Problem } from "./use-extended";

import useWidgetAPI from "utils/proxy/use-widget-api";

const endpoints = { paperlessngx: "statistics", changedetectionio: "info", miniflux: "counters" };

export default function KnowledgeDetails({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const selected = knowledgeSelected(widget.type, widget.knowledgeDetails);
  const { data, error } = useWidgetAPI(widget, selected.length ? endpoints[widget.type] : "");
  if (!selected.length) return null;
  if (error) return <Problem reason="down" />;
  if (!data) return null;
  const fields = selected.filter(
    (key) => typeof data[key] === "number" && Number.isFinite(data[key]) && data[key] >= 0,
  );
  if (!fields.length) return null;
  return (
    <section>
      <h4>{knowledgeLabel("heading", text.language)}</h4>
      <div className="sp-knowledge-grid">
        {fields.map((key) => (
          <Block
            key={key}
            literalLabel
            label={knowledgeLabel(key, text.language)}
            value={t("common.number", { value: data[key] })}
          />
        ))}
      </div>
    </section>
  );
}
