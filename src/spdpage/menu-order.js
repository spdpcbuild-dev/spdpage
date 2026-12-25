// The bookmarks menu can have an order of its own. What it does not name comes after, in the usual order.
export function inOrder(items, names) {
  if (!names?.length) return items;
  const place = new Map(names.map((name, index) => [name, index]));
  return items
    .map((item, index) => [place.get(item.name) ?? names.length + index, item])
    .sort(([left], [right]) => left - right)
    .map(([, item]) => item);
}

export const menuGroups = (groups, order) =>
  inOrder(groups, order?.groups).map((group) => ({
    ...group,
    bookmarks: inOrder(group.bookmarks, order?.links?.[group.name]),
  }));

export const nameList = (value) =>
  Array.isArray(value) ? value.filter((name) => typeof name === "string" && name.length <= 200).slice(0, 500) : [];

// The same order after a group got another name.
export const renamedInMenu = (order, from, to) =>
  order && {
    groups: order.groups.map((name) => (name === from ? to : name)),
    links: Object.fromEntries(Object.entries(order.links).map(([name, links]) => [name === from ? to : name, links])),
  };

export function normalizeMenuOrder(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const groups = nameList(value.groups);
  const links = Object.fromEntries(
    Object.entries(value.links && typeof value.links === "object" ? value.links : {})
      .slice(0, 200)
      .map(([group, names]) => [group, nameList(names)])
      .filter(([, names]) => names.length),
  );
  return groups.length || Object.keys(links).length ? { groups, links } : null;
}
