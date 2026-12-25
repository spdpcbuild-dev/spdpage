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

export const deletePage = (slug) => write(readPages().filter((page) => page.slug !== slug));
