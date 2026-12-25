import { useEditor } from "../editor-context";
import { headerForms } from "../forms";
import useText from "../text";

import { FormFields } from "./editor-panel";
import { SaveUndo, TextArea } from "./fields";
import useSavedForm from "./use-saved-form";

const { fields, start } = headerForms.search;
const entryOf = (data) => data.widgets.find((item) => item.name === "search");
// The further options in YAML travel under a name that no option has.
const EXTRA = "\n";
const read = (data) => {
  const entry = entryOf(data);
  return { ...(entry?.main ?? start), [EXTRA]: entry?.extra ?? "" };
};

// The search engine and how it behaves, wherever the field stands.
export default function SearchForm() {
  const text = useText();
  const { data, run, busy } = useEditor();
  const form = useSavedForm(read, ({ [EXTRA]: extra, ...main }) =>
    run({
      action: "save",
      kind: "widgets",
      path: entryOf(data)?.path,
      parent: [],
      name: "search",
      entry: { main, extra },
    }),
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        form.save();
      }}
    >
      <FormFields fields={fields} values={form.values} onChange={(name, value) => form.change({ [name]: value })} />
      <TextArea
        label={text("more")}
        rows={3}
        value={form.values[EXTRA]}
        onChange={(value) => form.change({ [EXTRA]: value })}
      />
      <a className="sp-docs" href="https://gethomepage.dev/widgets/info/search/" target="_blank" rel="noreferrer">
        {text("docs")}
      </a>
      <SaveUndo form={form} busy={busy} />
    </form>
  );
}
