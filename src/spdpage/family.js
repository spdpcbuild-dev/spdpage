// Simple pages for the people at home, each at an address of its own. Shared by the server and the browser.
// Which tiles they show stands in services.yaml and bookmarks.yaml: "showOn: home, kids", and "onMain: false" for what
// is not on the main page. The original Homepage ignores both.
import { lookKeys, lookOf, normalizeAppearance } from "./defaults";

export const slugPattern = /^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])?$/;
// Addresses that mean something else already.
const taken = ["api", "auth", "icons", "images", "locales", "spdpage", "static", "index", "robots", "favicon"];
export const freeSlug = (slug, locales = []) =>
  slugPattern.test(slug) && !taken.includes(slug) && !locales.some((locale) => locale.toLowerCase() === slug);

// "Strona domowa" becomes "strona-domowa".
export const slugOf = (name) =>
  String(name ?? "")
    .toLowerCase()
    .replaceAll("ł", "l")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 30)
    .replace(/^-+|-+$/g, "");

const switches = ["clock", "weather", "search", "details"];

export function normalizePage(value) {
  const slug = String(value?.slug ?? "");
  if (!slugPattern.test(slug)) return null;
  return {
    slug,
    ...preferences(value),
    name:
      String(value.name ?? "")
        .trim()
        .slice(0, 60) || slug,
    ...lookOf(normalizeAppearance(Object.fromEntries(lookKeys.map((key) => [key, value[key]])))),
    ...Object.fromEntries(switches.map((key) => [key, value[key] !== false])),
  };
}

export const newPage = {
  order: [],
  tiles: {},
  name: "",
  slug: "",
  ...lookOf(normalizeAppearance({})),
  ...Object.fromEntries(switches.map((key) => [key, true])),
};

export const pagesOf = (entry) =>
  String(Array.isArray(entry?.showOn) ? entry.showOn.join(",") : (entry?.showOn ?? ""))
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const onMain = (entry) => String(entry?.onMain ?? true) !== "false";

// A section that has lost everything goes too; one that was empty before stays as it was.
function sift(groups, wanted, keepEmpty) {
  return (groups ?? []).flatMap((group) => {
    if (group.bookmarks) {
      const bookmarks = group.bookmarks.filter(wanted);
      return bookmarks.length || (keepEmpty && !group.bookmarks.length) ? [{ ...group, bookmarks }] : [];
    }
    const services = (group.services ?? []).filter(wanted);
    const inner = sift(group.groups, wanted, keepEmpty);
    const empty = !(group.services?.length || group.groups?.length);
    return services.length || inner.length || (keepEmpty && empty) ? [{ ...group, services, groups: inner }] : [];
  });
}

export const forMain = (groups) => groups && sift(groups, onMain, true);
export const forPage = (groups, slug) => sift(groups, (entry) => pagesOf(entry).includes(slug), false);

// Use section and item names rather than YAML indices so main-page sorting cannot move a family's tiles.
export const familyKey = (kind, ...names) => JSON.stringify([kind, ...names]);

export function ordered(items, order = []) {
  const ranks = new Map(order.map((key, index) => [key, index]));
  return [...items].sort((a, b) => (ranks.get(a.key) ?? order.length) - (ranks.get(b.key) ?? order.length));
}

function preferences(value) {
  const valid = (key) => typeof key === "string" && key.length <= 1024 && /^\["(?:services|bookmarks)",/.test(key);
  const order = Array.isArray(value.order) ? [...new Set(value.order.filter(valid))].slice(0, 2000) : [];
  const tiles = {};
  for (const [key, item] of Object.entries(value.tiles ?? {}).slice(0, 2000)) {
    if (!valid(key) || !item || typeof item !== "object") continue;
    const own = {};
    if (typeof item.label === "string" && item.label.trim()) own.label = item.label.trim().slice(0, 120);
    if (typeof item.icon === "string" && item.icon.trim()) own.icon = item.icon.trim().slice(0, 500);
    if (typeof item.description === "string" && item.description.trim())
      own.description = item.description.trim().slice(0, 240);
    if (typeof item.details === "boolean") own.details = item.details;
    if (Object.keys(own).length) tiles[key] = own;
  }
  return { order, tiles };
}

// Apply customisations only after filtering membership. Never send hidden tile preferences to a family page.
export function familyView({ order = [], tiles = {}, ...page }, services, bookmarks) {
  const ranks = new Map(order.map((key, index) => [key, index]));
  const section = (kind, group) => {
    const path = [group.name];
    const rank = ranks.get(familyKey(kind, ...path)) ?? order.length;
    const collect = (current, names) => [
      ...(current[kind] ?? []).map((item) => ({
        key: familyKey(kind, ...names, item.name),
        item,
        groupName: current.name,
      })),
      ...(current.groups ?? []).flatMap((child) => collect(child, [...names, child.name])),
    ];
    const items = collect(group, path);
    if (!items.some(({ key }) => ranks.has(key) || tiles[key])) return { ...group, familyPosition: rank };
    const sorted = ordered(items, order).map(({ key, item, groupName }) => {
      const own = tiles[key] ?? {};
      return {
        ...item,
        familyGroup: groupName,
        ...(own.label && { familyLabel: own.label }),
        ...(own.icon && { icon: own.icon }),
        ...(own.description && { description: own.description }),
        ...(typeof own.details === "boolean" && { familyDetails: own.details }),
      };
    });
    return { ...group, familyPosition: rank, [kind]: sorted, groups: [] };
  };
  return {
    page,
    services: forPage(services, page.slug).map((group) => section("services", group)),
    bookmarks: forPage(bookmarks, page.slug).map((group) => section("bookmarks", group)),
  };
}
