import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

export function loadCatalogue(root, version) {
  const catalogue = JSON.parse(readFileSync(join(root, "docs/widget-catalogue.json"), "utf8"));
  if (catalogue.schema !== 1 || catalogue.version !== version) throw new Error("Catalogue version differs from checked-out app");
  const options = JSON.parse(readFileSync(join(root, "src/spdpage/widget-options.json"), "utf8"));
  const categories = JSON.parse(readFileSync(join(root, "src/spdpage/widget-categories.json"), "utf8"));
  const ids = catalogue.categories.flatMap((c) => c.widgets.map((w) => w.id));
  if (new Set(ids).size !== ids.length || ids.sort().join(",") !== Object.keys(options).sort().join(",")) throw new Error("Catalogue coverage mismatch");
  for (const group of catalogue.categories) {
    if (!group.title.en || !group.title.pl || group.widgets.map((w) => w.id).sort().join(",") !== categories[group.id]?.slice().sort().join(",")) throw new Error(`Invalid category: ${group.id}`);
    for (const item of group.widgets) {
      if (!item.name || !item.about.en || !item.about.pl || !item.views.standard || !item.icon) throw new Error(`Incomplete widget: ${item.id}`);
      for (const [view, variants] of Object.entries(item.views)) {
        if (!["standard","extended"].includes(view)) throw new Error("Invalid view");
        for (const lang of ["en", "pl"]) for (const scheme of ["dark", "light"]) {
          const image = variants?.[lang]?.[scheme];
          const filename = `${item.id}-${view}-${lang}-${scheme}.webp`;
          if (!image || image.file !== filename) throw new Error(`Missing localized image: ${filename}`);
          const path = join(root,"docs/widget-catalogue-images",filename);
          if (!existsSync(path) || createHash("sha256").update(readFileSync(path)).digest("hex") !== image.sha256) throw new Error(`Changed or absent image: ${filename}`);
        }
      }
    }
  }
  return catalogue;
}

export function catalogueGroups(catalogue, language) {
  return catalogue.categories.map((group) => ({
    id: group.id, name: group.title[language],
    items: group.widgets.map((w) => ({...w,type:w.id,about:w.about[language]})),
  }));
}

// The editable bilingual Markdown table is the actual copy displayed on the product site.
// JSON contains the immutable image/branch provenance, not another independent text list.
export function documentedCatalogueGroups(root, catalogue, language) {
  const file = join(root, "docs", `widget-catalogue${language === "pl" ? ".pl" : ""}.md`);
  const source = readFileSync(file, "utf8");
  const groups = new Map(catalogueGroups(catalogue, language).map(g => [g.id,g]));
  const output = [];
  let group;
  for (const line of source.split(/\r?\n/)) {
    const heading = /^## (.+?) <!--category-id:([a-zA-Z]+)-->$/.exec(line);
    if (heading) {
      const expected = groups.get(heading[2]);
      if (!expected || output.some(g => g.id === heading[2])) throw new Error(`Invalid documented category ${heading[2]}`);
      group = { id: expected.id, name: heading[1], items: [], expected };
      output.push(group);
      continue;
    }
    const row = /^\|\s*(.+?)\s*<!--widget-id:([a-z0-9_]+)-->\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/.exec(line);
    if (!row) continue;
    if (!group) throw new Error("Widget row without category");
    const item = group.expected.items.find(w => w.id === row[2]);
    if (!item || group.items.some(w => w.id === row[2])) throw new Error(`Unknown or repeated documented widget ${row[2]}`);
    const src = (view) => `widget-catalogue-images/${item.views[view]?.[language]?.dark.file}`;
    if (!row[4].includes(`src="${src("standard")}"`) ||
        (item.views.extended ? !row[5].includes(`src="${src("extended")}"`) : row[5] !== "—")) throw new Error(`Documented image mismatch: ${row[2]}`);
    group.items.push({...item,name:row[1],about:row[3]});
  }
  if (output.length !== groups.size) throw new Error("Documented categories incomplete");
  for (const group of output) if (group.items.length!==group.expected.items.length) throw new Error(`Documented widgets incomplete: ${group.id}`);
  return output.map(({expected,...group})=>group);
}

// The pinned Homepage images are native fixture captures, separate from SPDpage's current release manifest.
export function loadHomepageComparisons(root, catalogue) {
  const indexFile = join(root, "docs/gallery-prep/index.json");
  if (!existsSync(indexFile)) return {};
  const index = JSON.parse(readFileSync(indexFile, "utf8"));
  if (!index.fixture_only) throw new Error("Comparison must use synthetic fixtures");
  const byPath = new Map(index.images.map(image => [image.path, image]));
  const output = {};
  for (const {id} of catalogue.categories.flatMap(group => group.widgets)) {
    const variants = {};
    let count = 0;
    for (const language of ["en", "pl"]) {
      variants[language] = {};
      for (const scheme of ["dark", "light"]) {
        const path = index.preferred[`${id}/homepage/compact/${language}/${scheme}`];
        if (!path) continue;
        const image = byPath.get(path);
        if (!image || image.platform !== "homepage" || image.fixture !== true ||
            image.language !== language || image.scheme !== scheme || image.widget !== id ||
            !/^docs\/gallery-prep\/[a-zA-Z0-9._/-]+\.webp$/.test(path) || path.split("/").includes("..")) {
          throw new Error(`Invalid Homepage comparison: ${id}`);
        }
        const file = join(root, path);
        if (createHash("sha256").update(readFileSync(file)).digest("hex") !== image.sha256) {
          throw new Error(`Changed Homepage comparison: ${id}`);
        }
        variants[language][scheme] = { path, file: `${id}-${language}-${scheme}.webp`, width: image.size[0], height: image.size[1] };
        count += 1;
      }
    }
    if (count === 4) output[id] = variants;
    else if (count !== 0) throw new Error(`Incomplete Homepage comparison: ${id}`);
  }
  return output;
}
