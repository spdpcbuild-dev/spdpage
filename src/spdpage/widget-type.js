// Keep the saved widget type unchanged while sharing Seerr's present-day configuration.
export const canonicalWidgetType = (type) => (["overseerr", "jellyseerr"].includes(type) ? "seerr" : type);
