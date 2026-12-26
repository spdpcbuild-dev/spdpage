// These are editable configuration fields, not part of a public dashboard response.
export function privateFields(entry) {
  const visible = { ...entry };
  ["comment", "spdpageDiscoveryId", "spdpageAutoComment", "spdpageCommentOverride"].forEach(
    (key) => delete visible[key],
  );
  return visible;
}
