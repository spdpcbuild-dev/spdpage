const count = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : undefined);

export function pulseSummary(data) {
  return { nodes: count(data?.nodes), vms: count(data?.vms), containers: count(data?.containers) };
}

export function pulseResourceCounts(data) {
  const resources = Array.isArray(data?.resources) ? data.resources : data?.count === 0 ? [] : null;
  const partial = resources && Number.isSafeInteger(data?.count) && data.count !== resources.length;
  const ofType = (type) => {
    const matching = resources?.filter((resource) => resource.type === type);
    const total = count(data?.stats?.byType?.[type]) ?? (!partial ? matching?.length : undefined);
    if (total === undefined) return undefined;
    // Do not infer the active count from an incomplete page.
    if (!matching || partial || matching.length !== total) return total;
    // Preserve the established compact count format.
    const active = matching.filter((resource) => ["online", "running"].includes(resource.status)).length;
    return total === 0 ? 0 : `${active} / ${total}`;
  };
  return { nodes: ofType("node"), vms: ofType("vm"), containers: ofType("container") };
}
