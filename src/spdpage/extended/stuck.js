// Whether an entry of the queue of Sonarr, Radarr or Lidarr waits for a person: a warning, an error, a blocked import.
export const isStuck = ({ status, trackedDownloadState: tracked, trackedDownloadStatus: health }) =>
  ["warning", "error"].includes(String(health ?? "").toLowerCase()) ||
  ["failed", "warning", "downloadclientunavailable"].includes(String(status ?? "").toLowerCase()) ||
  ["importBlocked", "failedPending", "failed"].includes(tracked);
