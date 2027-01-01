import { TextArea } from "../components/fields";

import { agentLabels, parseNetdataAgents } from "./netdata-agents";

export default function NetdataAgentEditor({ locale, value, set, refresh }) {
  const [label, help, invalid] = agentLabels(locale);
  const { valid } = parseNetdataAgents(value);
  const refreshLabel = {
    en: "Refresh hosts after saving",
    pl: "Odśwież hosty po zapisaniu",
    de: "Hosts nach dem Speichern aktualisieren",
    es: "Actualizar hosts después de guardar",
    fr: "Actualiser les hôtes après enregistrement",
    it: "Aggiorna host dopo il salvataggio",
  };
  return (
    <>
      <TextArea
        label={label}
        help={valid ? help : invalid}
        value={value ?? ""}
        onChange={(next) => set("netdataAgents", next)}
        rows={3}
      />
      {refresh && (
        <button type="button" className="sp-button" onClick={() => refresh()}>
          {refreshLabel[String(locale).toLowerCase().split(/[-_]/)[0]] ?? refreshLabel.en}
        </button>
      )}
    </>
  );
}
