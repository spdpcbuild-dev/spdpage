import { useState } from "react";

import useText from "../text";
import { widgetCategories, widgetCategory, widgetChoices } from "../widget-categories";
import widgetOptions from "../widget-options.json";

import { Field, Select } from "./fields";

export default function WidgetPicker({ value, onChange }) {
  const text = useText();
  const [category, setCategory] = useState(() => widgetCategory(value));
  const [search, setSearch] = useState("");
  const choices = widgetChoices({ category, search, selected: value, language: text.language });

  // Browsing does not replace the configured widget or discard its credentials.
  // Keep the current selection visible even if the filters exclude it.
  const currentOutside = value && !choices.some(([type]) => type === value);
  const options = [
    ["", text("noWidget")],
    ...(currentOutside ? [[value, `${widgetOptions[value]?.title ?? value} (${text("widgetCurrent")})`]] : []),
    ...choices,
  ];

  return (
    <div className="sp-widget-picker">
      <Select
        label={text("widgetCategory")}
        value={category}
        options={[
          ["", text("widgetAllCategories")],
          ...widgetCategories.map((id) => [id, text(`widgetCategory_${id}`)]),
        ]}
        onChange={(next) => {
          setSearch("");
          setCategory(next);
        }}
      />
      <Field
        label={text("widgetSearch")}
        type="search"
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        placeholder={text("widgetSearchHint")}
        value={search}
        onChange={(next) => {
          setSearch(next);
          if (next.trim()) setCategory("");
        }}
      />
      <Select label={text("widget")} value={value} options={options} onChange={onChange} />
      <p className="sp-hint" role="status">
        {choices.length ? `${text("widgetMatches")}: ${choices.length}` : text("widgetNoMatches")}
      </p>
    </div>
  );
}
