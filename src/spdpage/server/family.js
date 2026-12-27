// The list of simple pages, in config/spdpage/pages.json.
import { join } from "path";

import { freeSlug, normalizePage } from "spdpage/family";
import { DATA_DIR, listThemes, listUploads, readJson, writeAtomic } from "spdpage/server/store";
import { EditError } from "spdpage/server/yaml-text";

const { i18n } = require("../../../next-i18next.config");

export const FILE = join(DATA_DIR, "pages.json");
const MAX_PAGES = 10;

export function readPages() {
  const data = readJson(FILE);
  const seen = new Set();
  const uploads = listUploads();
  const themes = listThemes().map(({ id }) => id);
  return (Array.isArray(data?.pages) ? data.pages : [])
    .map(normalizePage)
    .filter((page) => page && !seen.has(page.slug) && seen.add(page.slug))
    .slice(0, MAX_PAGES)
    .map((page) => ({
      ...page,
      theme: themes.includes(page.theme) ? page.theme : (themes[0] ?? "nebula"),
      wallpaper:
        page.wallpaper.startsWith("upload:") && !uploads.includes(page.wallpaper.slice(7)) ? "theme" : page.wallpaper,
    }));
}

const write = (pages) => {
  writeAtomic(FILE, `${JSON.stringify({ pages }, null, 2)}\n`);
  return readPages();
};

export function savePage(value, before) {
  const page = normalizePage(value);
  if (!page || !freeSlug(page.slug, i18n.locales)) throw new EditError("slug");
  const pages = readPages();
  const at = pages.findIndex(({ slug }) => slug === before);
  if (pages.some(({ slug }, index) => slug === page.slug && index !== at)) throw new EditError("slugTaken");
  if (before && at < 0) throw new EditError("changed");
  if (!before && pages.length >= MAX_PAGES) throw new EditError("tooManyPages");
  return write(at < 0 ? [...pages, page] : pages.map((item, index) => (index === at ? page : item)));
}

// A visitor can change only the theme of an existing family page, not its other settings.
export function setPageTheme(slug, theme) {
  if (typeof slug !== "string" || typeof theme !== "string" || !listThemes().some(({ id }) => id === theme)) {
    throw new EditError("shape");
  }
  if (!readPages().some((page) => page.slug === slug)) throw new EditError("missing");
  // Preserve the original file, including other pages and any settings this version does not know.
  const data = readJson(FILE);
  const at = data.pages.findIndex((page) => String(page?.slug ?? "") === slug);
  if (at < 0) throw new EditError("missing");
  if (data.pages[at].theme !== theme) {
    const pages = data.pages.map((page, index) => (index === at ? { ...page, theme } : page));
    writeAtomic(FILE, `${JSON.stringify({ ...data, pages }, null, 2)}\n`);
  }
  return theme;
}

export const deletePage = (slug) => write(readPages().filter((page) => page.slug !== slug));
