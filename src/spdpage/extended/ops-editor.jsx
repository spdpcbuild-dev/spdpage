import { Select } from "../components/fields";
import Toggle from "../components/toggle";
import useText from "../text";

import { opsChange, opsFields, opsLabel, opsLimit, opsSelection } from "./ops-settings";

export default function OpsEditor({ type, values, set }) {
  const text = useText();
  const label = (name) => opsLabel(name, text.language);
  const fields = opsSelection(type, values.opsDetails);
  return (
    <fieldset>
      <legend>{label("options")}</legend>
      {(!["apcups", "moonraker", "komodo", "pulse", "homebridge"].includes(type) ||
        (type === "komodo" && fields.some((field) => field.endsWith("List")))) && (
        <Select
          label={label("count")}
          value={String(opsLimit(values))}
          options={Array.from({ length: 20 }, (_, i) => [String(i + 1), String(i + 1)])}
          onChange={(value) => set("opsLimit", value)}
        />
      )}
      <div className="sp-checks">
        {opsFields[type].map((name) => (
          <Toggle
            key={name}
            checked={fields.includes(name)}
            onChange={(value) => set("opsDetails", opsChange(type, values.opsDetails, name, value))}
          >
            {label(name)}
          </Toggle>
        ))}
      </div>
    </fieldset>
  );
}
