// Where each page of the editor leads back to. A page of a tile or a bookmark goes back to its section, unfolded.
const lists = { service: "home", bookmark: "bookmarks", host: "hosts", header: "widgets", menu: "bookmarks" };
const kinds = { service: "services", bookmark: "bookmarks" };

const listOf = (view) => {
  if (view.page === "group") return view.kind === "bookmarks" ? "bookmarks" : "home";
  return lists[view.page] ?? (view.sorting ? "bookmarks" : "home");
};

// The section of an entry, by the first step of its path.
const sectionOf = (view, data) => {
  if (view.page === "group") return view.entry?.name;
  const first = (view.entry?.path ?? view.parent)?.[0];
  return data?.[kinds[view.page]]?.find((item) => item.group && item.path[0] === first)?.name;
};

// One level up, or null where the editor closes. `within` is the path of the group that is unfolded, `item` the entry
// that was left, so the list can show it again.
export function upFrom(view, data) {
  if (view.group) return { page: view.page };
  if (view.page === "home" || (view.bookmarkOnly && view.page === "bookmarks" && !view.sorting)) return null;
  const page = listOf(view);
  if (!kinds[view.page] && view.page !== "group") return { page };
  return {
    page,
    group: sectionOf(view, data),
    within: view.page === "group" ? undefined : (view.entry?.path.slice(0, -1) ?? view.parent),
    item: view.page === "group" ? undefined : view.entry?.name,
  };
}

export function depthOf(view, data) {
  let depth = 1;
  for (let up = upFrom(view, data); up; up = upFrom({ ...up, bookmarkOnly: view.bookmarkOnly }, data)) depth += 1;
  return depth;
}
