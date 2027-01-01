// Widgets of Homepage that have an extended look in SPDpage.
export const extendedTypes = [
  "plex",
  "jellyfin",
  "emby",
  "immich",
  "photoprism",
  "nextcloud",
  "qbittorrent",
  "speedtest",
  "uptimekuma",
  "peanut",
  "netdata",
  "portainer",
  "sonarr",
  "radarr",
  "lidarr",
  "seerr",
  "overseerr",
  "jellyseerr",
];
export const hasExtended = (type) => extendedTypes.includes(type);

// Those with a number of rows or photos to choose.
export const hasPhotos = (type) => type === "immich" || type === "photoprism";
const counted = ["jellyfin", "emby", "immich", "photoprism"];
export const plexCounts = ["showMovies", "showSeries", "showAlbums"];
export const hasCount = (type) => counted.includes(type);

// Widgets of SPDpage with lists of their own. They are extended until this is switched off.
const withLists = [
  "battlenet",
  "dozzle",
  "gog",
  "nintendo",
  "psn",
  "retroachievements",
  "riot",
  "rustdesk",
  "steam",
  "wargaming",
  "xbox",
];
export const hasLists = (type) => withLists.includes(type);
export const isExtended = ({ type, extended }) =>
  extended === undefined || extended === "" ? hasLists(type) : String(extended) === "true";
