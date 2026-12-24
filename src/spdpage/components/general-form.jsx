import { useState } from "react";

import { useEditor } from "../editor-context";
import { generalFields } from "../forms";
import useText from "../text";

import { FormFields } from "./editor-panel";
import { SaveRow } from "./fields";

// The options of settings.yaml.
export default function GeneralForm() {
  const text = useText();
  const { data, run, busy } = useEditor();
  const [values, setValues] = useState(data.general);
  const [done, setDone] = useState(false);
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const all = Object.fromEntries(generalFields.map(({ name }) => [name, values[name] ?? ""]));
        setDone(await run({ action: "general", values: all }));
      }}
    >
      <p className="sp-hint">{text("generalHelp")}</p>
      <FormFields
        fields={generalFields.filter(({ elsewhere }) => !elsewhere)}
        values={values}
        onChange={(name, value) => {
          setDone(false);
          setValues((current) => ({ ...current, [name]: value }));
        }}
      />
      {done && <p role="status">{text("saved")}</p>}
      <SaveRow busy={busy} />
    </form>
  );
}
