import { readingDefaults, readingOptions } from "./reading-extra-settings";

export const mediaExtraOptions = {
  ...readingOptions,
  bazarr: [
    "bazarr.missingEpisodes",
    "bazarr.missingMovies",
    "ext_mediaEpisodeHistory",
    "ext_mediaMovieHistory",
    "ext_mediaSubtitleLanguages",
    "ext_mediaSubtitleProvider",
    "ext_mediaSubtitleScore",
    "ext_mediaSubtitleTimestamp",
  ],
  prowlarr: [
    "ext_mediaIndexers",
    "prowlarr.numberOfQueries",
    "prowlarr.numberOfGrabs",
    "prowlarr.numberOfFailQueries",
    "prowlarr.numberOfFailGrabs",
    "ext_mediaResponse",
    "ext_mediaGrabResponse",
    "ext_mediaRssQueries",
    "ext_mediaAuthQueries",
    "ext_mediaFailedRss",
    "ext_mediaFailedAuth",
  ],
  jackett: ["ext_mediaIndexers", "ext_mediaIndexerStatus", "ext_mediaIndexerType", "ext_mediaIndexerLanguage"],
  maintainerr: [
    "ext_mediaCleanup",
    "maintainerr.itemsHandled",
    "maintainerr.episodesHandled",
    "maintainerr.moviesHandled",
    "maintainerr.showsHandled",
    "maintainerr.seasonsHandled",
    "maintainerr.reclaimable",
    "maintainerr.movieReclaimable",
    "maintainerr.showReclaimable",
    "maintainerr.totalCapacity",
    "ext_mediaFree",
    "ext_mediaBytesHandled",
    "ext_mediaCollections",
    "ext_mediaReclaimableCount",
    "ext_mediaInactiveCount",
    "ext_mediaTopCollections",
    "ext_mediaItemCount",
    "ext_mediaTotalSize",
  ],
  tautulli: [
    "ext_playing",
    "ext_mediaStreams",
    "ext_mediaDirect",
    "ext_mediaTranscodes",
    "ext_mediaDirectStream",
    "ext_mediaBandwidth",
    "ext_mediaHistory",
    "ext_mediaProgress",
    "ext_mediaPlaybackDate",
  ],
  kavita: [
    "ext_mediaLibrary",
    "kavita.seriesCount",
    "kavita.totalFiles",
    "ext_mediaChapters",
    "ext_mediaVolumes",
    "ext_mediaGenres",
    "ext_mediaTags",
    "ext_mediaPeople",
    "ext_mediaTotalSize",
  ],
};
export const mediaExtraTypes = Object.keys(mediaExtraOptions);
export const selectedMediaDetails = (widget) =>
  widget.mediaDetails === undefined || widget.mediaDetails === ""
    ? (readingDefaults[widget.type] ?? mediaExtraOptions[widget.type] ?? [])
    : String(widget.mediaDetails)
        .split(",")
        .filter((name) => (mediaExtraOptions[widget.type] ?? []).includes(name));
