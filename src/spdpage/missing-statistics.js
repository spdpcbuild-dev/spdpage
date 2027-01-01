// Use the ARR library statistics for monitored, released content. Missing statistics
// are unknown rather than a misleading zero (older installations may omit them).
export function missingFromStatistics(entries, countKey, fileKey) {
  if (!Array.isArray(entries)) return null;
  let missing = 0;
  for (const entry of entries) {
    if (entry.monitored === false) continue;
    const count = entry.statistics?.[countKey];
    const files = entry.statistics?.[fileKey];
    if (!Number.isFinite(count) || !Number.isFinite(files)) return null;
    missing += Math.max(0, count - files);
  }
  return missing;
}
