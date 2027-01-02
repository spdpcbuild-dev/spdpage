import { useContext, useMemo } from "react";
import { useMetricObservation } from "spdpage/extended/metric-context";
import { SettingsContext } from "utils/contexts/settings";

import Block from "./block";
import Error from "./error";
import { BlockHighlightContext } from "./highlight-context";

import { isExtended } from "spdpage/extended/kinds";
import useGrid from "spdpage/grid";
import { buildHighlightConfig } from "utils/highlights";

const ALIASED_WIDGETS = {
  pialert: "netalertx",
  hoarder: "karakeep",
  jellyseerr: "seerr",
  overseerr: "seerr",
};

// Names that were in the documentation of Homepage, though the tiles have the fields under others.
const RENAMED = { "gitlab.events": "gitlab.groups", "strelaysrv.bytesProxied": "strelaysrv.dataRelayed" };

export default function Container({ error = false, children, service }) {
  const { settings } = useContext(SettingsContext);
  useMetricObservation(children, error, Block);
  const grid = useGrid({
    four: ["jellyfin", "emby"].includes(service?.widget?.type),
    grouped: service?.widget?.type,
    standard: service?.widget && !isExtended(service.widget),
  }); // like Plex

  const highlightConfig = useMemo(
    () => buildHighlightConfig(settings?.blockHighlights, service?.widget?.highlight, service?.widget?.type),
    [settings?.blockHighlights, service?.widget?.highlight, service?.widget?.type],
  );

  if (error) {
    if (settings.hideErrors || service.widget.hide_errors) {
      return null;
    }

    return <Error service={service} error={error} />;
  }

  const childrenArray = Array.isArray(children) ? children : [children];

  let visibleChildren = childrenArray;
  let fields = service?.widget?.fields;
  if (typeof fields === "string") fields = JSON.parse(service.widget.fields);
  const type = service?.widget?.type;
  if (fields && type) {
    // if the field contains a "." then it most likely contains a common loc value
    // logic now allows a fields array that can look like:
    // fields: [ "resources.cpu", "resources.mem", "field"]
    // or even
    // fields: [ "resources.cpu", "widget_type.field" ]
    visibleChildren = childrenArray?.filter((child) =>
      fields.some((field) => {
        let fullField = field;
        if (!field.includes(".")) {
          fullField = `${type}.${field}`;
        }
        fullField = RENAMED[fullField] ?? fullField;
        let matches = fullField === (child?.props?.field || child?.props?.label);
        // check if the field is an 'alias'
        if (matches) {
          return true;
        } else if (ALIASED_WIDGETS[type]) {
          matches = fullField.replace(type, ALIASED_WIDGETS[type]) === (child?.props?.field || child?.props?.label);

          return matches;
        }
        // no match
        return false;
      }),
    );
  }
  visibleChildren = visibleChildren.filter(Boolean);
  // More than four numbers go on in the next line.
  const many = visibleChildren.length > 4 ? " flex-wrap *:basis-1/5" : "";
  const content = (
    <div ref={grid} className={`relative flex flex-row w-full service-container${many}`}>
      {visibleChildren}
    </div>
  );

  if (!highlightConfig) {
    return content;
  }

  return <BlockHighlightContext.Provider value={highlightConfig}>{content}</BlockHighlightContext.Provider>;
}
