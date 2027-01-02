import { useEditor } from "../editor-context";
import { generalFields } from "../forms";
import { sectionDisplay } from "../section-display";
import useText from "../text";

import { FormFields } from "./editor-panel";
import { SaveUndo } from "./fields";
import useSavedForm from "./use-saved-form";

const read = (data) => ({ sectionDisplay: sectionDisplay(data.general), ...data.general });

// The options of settings.yaml.
export default function GeneralForm() {
  const text = useText();
  const { run, busy } = useEditor();
  const form = useSavedForm(read, (values) =>
    run({
      action: "general",
      values: Object.fromEntries(generalFields.map(({ name }) => [name, values[name] ?? ""])),
    }),
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        form.save();
      }}
    >
      <p className="sp-hint">{text("generalHelp")}</p>
      <FormFields
        fields={generalFields.filter(({ elsewhere }) => !elsewhere)}
        values={form.values}
        onChange={(name, value) => form.change({ [name]: value })}
      />
      <SaveUndo form={form} busy={busy} />
    </form>
  );
}
