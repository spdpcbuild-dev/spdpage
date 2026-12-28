import catalogue from "./widget-localization.json";

const languages = ["en", "pl", "de", "es", "fr", "it"];
function translated(group, key, language) {
  const values = Object.hasOwn(group, key) ? group[key] : null;
  const index = languages.indexOf((language ?? "en").slice(0, 2).toLowerCase());
  return values?.[Math.max(0, index)] ?? key;
}

export const widgetOptionLabel = (name, language) => translated(catalogue.options, name, language);
export const widgetChoiceLabel = (name, language) => translated(catalogue.choices, name, language);

export function widgetHelpText(type, english, language) {
  return Object.hasOwn(catalogue.helps, type) ? translated(catalogue.helps, type, language) : english;
}

// A configured field ID can differ from the actual translated label in the widget.
// Keep the field ID for YAML and selections; only translate what the editor displays.
const aliases = {
  "arcane.running": "docker.running",
  "arcane.stopped": "dockhand.stopped",
  "arcane.total": "dockhand.total",
  "arcane.images_used": "resources.used",
  "gitlab.events": "ui.widgetEvents",
  "unifi_drive.total": "resources.total",
  "unifi_drive.used": "resources.used",
  "unifi_drive.available": "resources.free",
  "unifi_drive.status": "widget.status",
  "unraid.memoryPercent": "unraid.memoryUsed",
  "unraid.arrayUsedSpace": "unraid.arrayUsed",
  "unraid.arrayUsedPercent": "unraid.arrayUsed",
};

export function widgetFieldLabel(t, type, name, values = {}) {
  const key = name.includes(".") ? name : `${type}.${name}`;
  if (type === "unraid") {
    const pool = name.match(/^(pool[1-4])(UsedSpace|FreeSpace|UsedPercent)$/);
    if (pool) {
      const field = pool[2] === "FreeSpace" ? "poolFree" : "poolUsed";
      return t(`unraid.${field}`, { pool: values[pool[1]] || pool[1] });
    }
  }
  const i18nKey = Object.hasOwn(aliases, key) ? aliases[key] : key;
  return t(i18nKey, { defaultValue: name });
}
