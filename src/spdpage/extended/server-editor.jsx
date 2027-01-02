import { Field, Select } from "../components/fields";
import Toggle from "../components/toggle";
import useText from "../text";

import { limitOf, serverChange, serverFields, serverLabel, serverSelection, split } from "./server-fields";

import useWidgetAPI from "utils/proxy/use-widget-api";

const endpoints = {
  truenas: "disks",
  netmap: "devices",
  checkmk: "host_details",
  beszel: "systems",
  scrutiny: "summary",
};
function choicesOf(type, data) {
  if (type === "truenas" && Array.isArray(data)) return data.map((item) => [item.name, item.name]);
  if (type === "netmap" && Array.isArray(data))
    return data.map((item) => [item.device_id, item.display_name || item.hostname || item.ip_address]);
  if (type === "checkmk" && Array.isArray(data?.value))
    return data.value.map((item) => [item.extensions?.name || item.id, item.title || item.id]);
  if (type === "beszel" && Array.isArray(data?.items)) return data.items.map((item) => [item.id, item.name]);
  if (type === "scrutiny" && data?.data?.summary)
    return Object.entries(data.data.summary)
      .filter(([, item]) => item?.device && !item.device.archived)
      .map(([id, { device }]) => [id, device.friendly_name || device.label || device.device_name || device.model_name]);
  return [];
}

export default function ServerEditor({ identity, type, values, set }) {
  const language = useText().language;
  const label = (name) => serverLabel(name, language);
  const fields = serverSelection(type, values.serverDetails);
  const { data } = useWidgetAPI(
    identity ?? {},
    identity && (type !== "truenas" || Number(values.version ?? 1) >= 2) ? endpoints[type] : "",
  );
  const choices = choicesOf(type, data).filter(([id]) => id !== undefined && id !== null);
  const picked = split(values.serverSelection);
  return (
    <fieldset>
      <legend>{label("options")}</legend>
      <Field
        label={label("selection")}
        value={values.serverSelection ?? ""}
        onChange={(value) => set("serverSelection", value)}
      />
      {choices.length > 0 && (
        <label className="sp-field">
          {label("choose")}
          <select
            multiple
            size={Math.min(8, choices.length)}
            value={picked}
            onChange={(event) =>
              set("serverSelection", Array.from(event.target.selectedOptions, (option) => option.value).join(","))
            }
          >
            {choices.map(([id, name]) => (
              <option key={id} value={String(id)}>
                {name || id}
              </option>
            ))}
          </select>
        </label>
      )}
      <Select
        label={label("limit")}
        value={String(limitOf(values.serverLimit))}
        options={Array.from({ length: 100 }, (_, index) => [String(index + 1), String(index + 1)])}
        onChange={(value) => set("serverLimit", value)}
      />
      <div className="sp-checks">
        {serverFields[type].map((key) => (
          <Toggle
            key={key}
            checked={fields.includes(key)}
            onChange={(checked) => set("serverDetails", serverChange(type, values.serverDetails, key, checked))}
          >
            {label(key)}
          </Toggle>
        ))}
      </div>
    </fieldset>
  );
}
