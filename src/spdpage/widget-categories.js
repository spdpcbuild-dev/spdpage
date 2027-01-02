import categories from "./widget-categories.json";
import widgetOptions from "./widget-options.json";
import { canonicalWidgetType } from "./widget-type";

export const widgetCategories = Object.keys(categories);
const categoryByType = new Map(
  Object.entries(categories).flatMap(([category, types]) => types.map((type) => [type, category])),
);

export function widgetCategory(type) {
  return categoryByType.get(canonicalWidgetType(type)) ?? (type ? "other" : "");
}

// Ignore punctuation and accents so that "Pi-hole", "pi hole" and "pihole" match.
const normalized = (value) =>
  value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

export function widgetChoices({ category = "", search = "", selected = "", language = "en" } = {}) {
  const match = normalized(search);
  const known = Object.entries(widgetOptions).map(([type, { title }]) => [type, title]);
  if (selected && !widgetOptions[selected]) known.push([selected, selected]);
  return known
    .filter(([type, title]) =>
      match
        ? normalized(type).includes(match) || normalized(title).includes(match)
        : !category || widgetCategory(type) === category,
    )
    .sort((a, b) => a[1].localeCompare(b[1], language));
}
