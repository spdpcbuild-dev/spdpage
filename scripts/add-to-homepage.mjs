// Puts the widgets of SPDpage into the source of another Homepage, with the look they have here.
//
//   node scripts/add-to-homepage.mjs <folder of the other Homepage> [widgets, none = all]
//   node scripts/add-to-homepage.mjs ../homepage steam dozzle extended
//
// "extended" stands for the extended tiles of Plex, Jellyfin, Emby, qBittorrent, Immich, PhotoPrism, Nextcloud, Portainer,
// Sonarr, Radarr, Lidarr and Seerr.
// Made for Homepage 2.11.0. It can be run again; what is already there is not added twice.
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const from = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [folder, ...names] = process.argv.slice(2);
const all = [
  ...["hbm", "netmap", "psn", "steam", "wargaming", "battlenet", "xbox", "retroachievements", "riot", "nintendo"],
  ...["gog", "dozzle", "rustdesk", "extended"],
];
const wanted = names.length > 0 ? names : all;
const to = folder && resolve(folder);
const stop = (words) => {
  console.error(words);
  process.exit(1);
};
if (!to || !existsSync(join(to, "src/widgets/widgets.js"))) stop("Give the folder with the source of Homepage.");
if (to === from) stop("This is SPDpage itself; it has these widgets already.");
const strange = wanted.filter((name) => !all.includes(name));
if (strange.length > 0) stop(`Not known: ${strange.join(", ")}. Choose from: ${all.join(", ")}`);

const copy = (path) =>
  cpSync(join(from, path), join(to, path), { recursive: true, filter: (file) => !/\.test\.jsx?$/.test(file) });
// Puts `added` before or after `place`, once.
function edit(path, place, added, { before = false } = {}) {
  const file = join(to, path);
  const text = readFileSync(file, "utf8");
  if (text.includes(added.trim())) return;
  if (!text.includes(place)) stop(`${path} looks different than in Homepage 2.11.0: no "${place.trim()}" there.`);
  writeFileSync(
    file,
    text.replace(place, () => (before ? added + place : place + added)),
  );
}

const widgets = wanted.filter((name) => name !== "extended");
const extended = wanted.includes("extended");

for (const path of [
  "gaming",
  "extended/rows.jsx",
  "extended/full.js",
  "defaults.js",
  "own-theme.js",
  "menu-order.js",
  "server/store.js",
]) {
  copy(`src/spdpage/${path}`);
}
if (wanted.includes("psn")) {
  for (const path of [
    "attention.js",
    "context.jsx",
    "components/widget-health.jsx",
    "diagnostics.js",
    "widget-monitor.js",
    "text.js",
    "languages",
  ]) {
    copy(`src/spdpage/${path}`);
  }
}
edit("src/pages/_app.jsx", 'import "styles/theme.css";\n', 'import "spdpage/gaming/tiles.css";\n');

for (const name of widgets) {
  copy(`src/widgets/${name}`);
  edit("src/widgets/widgets.js", "const widgets = {\n", `  ${name},\n`);
  edit(
    "src/widgets/components.js",
    "const components = {\n",
    `  ${name}: dynamic(() => import("./${name}/component")),\n`,
  );
  const file = join(to, "src/widgets/widgets.js");
  const line = `import ${name} from "./${name}/widget";\n`;
  const text = readFileSync(file, "utf8");
  if (!text.includes(line)) writeFileSync(file, line + text);
}

for (const language of ["en", "pl", "de", "es", "fr", "it"]) {
  const file = join(to, `public/locales/${language}/common.json`);
  const ours = JSON.parse(readFileSync(join(from, `public/locales/${language}/common.json`), "utf8"));
  const theirs = JSON.parse(readFileSync(file, "utf8"));
  for (const name of widgets) theirs[name] = ours[name];
  writeFileSync(file, `${JSON.stringify(theirs, null, 4)}\n`);
}

const helpers = "src/utils/config/service-helpers.js";
const listed = "          mappings,\n          display,\n";
const set = '        if (type === "unifi") {\n';
if (wanted.includes("dozzle")) {
  edit(helpers, listed, "\n          // dozzle\n          list,\n");
  edit(helpers, set, '        if (type === "dozzle" && list) widget.list = list;\n', { before: true });
}
if (extended) {
  for (const path of [
    "spdpage/extended",
    "spdpage/text.js",
    "spdpage/languages",
    "spdpage/clock.js",
    "spdpage/context.jsx",
    "pages/api/spdpage/extended.js",
  ]) {
    copy(`src/${path}`);
  }
  edit(
    helpers,
    listed,
    "\n          // extended tiles\n          extended,\n          showCount,\n          showMovies,\n          showSeries,\n          showAlbums,\n          downloadsBy,\n",
  );
  edit(
    helpers,
    set,
    '        if (String(extended) === "true") widget.extended = true;\n        if (showCount) widget.showCount = showCount;\n        if (showMovies !== undefined) widget.showMovies = showMovies;\n        if (showSeries !== undefined) widget.showSeries = showSeries;\n        if (showAlbums !== undefined) widget.showAlbums = showAlbums;\n        if (downloadsBy) widget.downloadsBy = downloadsBy;\n',
    { before: true },
  );
  const view = "src/components/services/widget.jsx";
  edit(
    view,
    'import { useTranslation } from "next-i18next/pages";\n',
    'import Extended, { hasExtended, plainWidget } from "spdpage/extended";\n',
  );
  const file = join(to, view);
  writeFileSync(
    file,
    readFileSync(file, "utf8").replace("{ ...service, widget };", "{ ...service, widget: plainWidget(widget) };"),
  );
  edit(
    view,
    "<ServiceWidget service={fullService} />\n",
    "        {widget.extended && hasExtended(widget.type) && <Extended widget={widget} />}\n",
  );
}
console.log(
  `Added: ${wanted.join(", ")}. Now build that Homepage as usual, for example: docker build -t homepage:widgets .`,
);
