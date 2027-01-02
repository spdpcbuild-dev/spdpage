// Keep the Homepage-compatible disableCollapse option and add only one optional SPDpage flag.
// The three-state editor value is derived instead of creating competing settings in settings.yaml.
export const sectionDisplayOptions = ["switches", "headers", "expanded"];

export function sectionDisplay(settings = {}) {
  if ([true, "true"].includes(settings.disableCollapse)) return "expanded";
  return [true, "true"].includes(settings.hideSectionSwitches) ? "headers" : "switches";
}
