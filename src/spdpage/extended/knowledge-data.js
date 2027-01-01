// Aggregate only, no document/watch/feed names, URLs, IDs or personal text.
export const count = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : null);
const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const parse = (data) => (typeof Buffer !== "undefined" && Buffer.isBuffer(data) ? JSON.parse(data.toString()) : data);

export function paperlessCounts(response) {
  const data = parse(response);
  if (!object(data)) return null;
  const stats = Object.fromEntries(
    [
      "documents_total",
      "documents_inbox",
      "tag_count",
      "correspondent_count",
      "document_type_count",
      "storage_path_count",
      "character_count",
    ].map((key) => [key, count(data[key])]),
  );
  const types = data.document_file_type_counts;
  if (
    Array.isArray(types) &&
    types.every((row) => typeof row?.mime_type === "string" && count(row.mime_type_count) !== null)
  ) {
    const categories = { pdf: 0, image: 0, text: 0, other: 0 };
    for (const { mime_type: type, mime_type_count: value } of types) {
      const key =
        type === "application/pdf"
          ? "pdf"
          : type.startsWith("image/")
            ? "image"
            : type.startsWith("text/")
              ? "text"
              : "other";
      categories[key] += value;
    }
    Object.assign(stats, categories);
  }
  return stats;
}
export function watchCounts(response) {
  const data = parse(response);
  if (!object(data)) return null;
  const watches = Object.values(data);
  if (!watches.every(object)) return null;
  const counted = (valid, include) => (watches.every(valid) ? watches.filter(include).length : null);
  const paused = counted(
    (row) => typeof row.paused === "boolean",
    (row) => row.paused,
  );
  return {
    totalObserved: watches.length,
    diffsDetected: counted(
      (row) => count(row.last_changed) !== null && typeof row.viewed === "boolean",
      (row) => row.last_changed > 0 && !row.viewed,
    ),
    paused,
    active: paused !== null ? watches.length - paused : null,
    errors: counted(
      (row) => row.last_error === null || typeof row.last_error === "string",
      (row) => Boolean(row.last_error),
    ),
    muted: counted(
      (row) => typeof row.notification_muted === "boolean",
      (row) => row.notification_muted,
    ),
    neverChecked: counted(
      (row) => count(row.last_checked) !== null,
      (row) => row.last_checked === 0,
    ),
  };
}
export function feedCounts(response) {
  const data = parse(response);
  if (!object(data)) return null;
  const valid = (value) => object(value) && Object.values(value).every((item) => count(item) !== null);
  const sum = (value) => (valid(value) ? Object.values(value).reduce((total, n) => total + n, 0) : null);
  const reads = data.reads;
  const unreads = data.unreads;
  return {
    read: sum(reads),
    unread: sum(unreads),
    unreadFeeds: valid(unreads) ? Object.values(unreads).filter((value) => value > 0).length : null,
    reportingFeeds:
      valid(reads) && valid(unreads) ? new Set([...Object.keys(reads), ...Object.keys(unreads)]).size : null,
  };
}
