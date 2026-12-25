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
    name:
      String(value.name ?? "")
        .trim()
        .slice(0, 60) || slug,
    ...lookOf(normalizeAppearance(Object.fromEntries(lookKeys.map((key) => [key, value[key]])))),
    ...Object.fromEntries(switches.map((key) => [key, value[key] !== false])),
  };
}

export const newPage = {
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
