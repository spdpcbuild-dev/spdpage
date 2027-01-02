// The parts of docs/spdpage(.pl).md that can be read from the program itself: themes, settings with their choices, the
// example for settings.yaml and the files written. "node website/manual.mjs" puts them into the documents, the project
// page takes them fresh with every build, and a test stops a release whose manual does not agree with the program.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const fail = (message) => {
  throw new Error(`website/manual.mjs: ${message}`);
};

// A plain object or list from a source file, which cannot be imported here because of what else it imports.
function literal(path, name) {
  const source = read(path);
  const start = source.search(new RegExp(`^(export )?const ${name} = `, "m"));
  if (start < 0) fail(`no "${name}" in ${path}`);
  const from = source.indexOf("= ", start) + 2;
  const end = source[from] === "{" ? source.indexOf("\n};", from) + 2 : source.indexOf("];", from) + 1;
  return new Function(`return (${source.slice(from, end)});`)();
}

const defaults = literal("src/spdpage/defaults.js", "defaults");
const choices = literal("src/spdpage/defaults.js", "choices");
const scales = literal("src/spdpage/defaults.js", "scales");
const wallpapers = literal("src/spdpage/components/appearance-panel.jsx", "builtin");
const said = { en: literal("src/spdpage/text.js", "en"), pl: literal("src/spdpage/text.js", "pl") };
const themes = readdirSync(join(root, "public/spdpage/themes"))
  .map((id) => ({ id, ...JSON.parse(read(`public/spdpage/themes/${id}/theme.json`)) }))
  .sort((a, b) => a.order - b.order);
const limitOf = (key) =>
  Number(new RegExp(`clamp\\(source\\.${key} [^,]+, (\\d+)`).exec(read("src/spdpage/defaults.js"))?.[1]) ||
  fail(`no limit of "${key}" in src/spdpage/defaults.js`);

const words = {
  en: {
    choose: "Choices",
    range: "From",
    to: "to",
    first: "At first",
    light: "light",
    dark: "dark",
    seconds: "s",
    own: "your own theme's folder name",
    and: "and",
    gear: "Gear",
    edit: "Edit",
    chartSession:
      "Opted-in widget charts keep collecting while the dashboard is open, including with a closed preview; source-native histories are retrieved from their own service. Local session samples are not persisted across a full dashboard reload.",
    also: "The editor also writes the YAML files, `custom.css` and `custom.js`. Your own themes are in `config/themes/`.",
  },
  pl: {
    choose: "Do wyboru",
    range: "Od",
    to: "do",
    first: "Na początku",
    light: "jasny",
    dark: "ciemny",
    seconds: "s",
    own: "nazwa folderu własnego motywu",
    and: "i",
    gear: "Koło zębate",
    edit: "Edytuj",
    chartSession:
      "Włączone wykresy widgetów zbierają odczyty podczas działania dashboardu, także przy zamkniętym podglądzie; historia natywna pochodzi z danego narzędzia. Próbki lokalnej sesji nie są zapisywane po pełnym przeładowaniu dashboardu.",
    also: "Edytor zapisuje też pliki YAML, `custom.css` i `custom.js`. Własne motywy są w `config/themes/`.",
  },
};

// Where each setting is and which texts describe it: [setting, name, hint, start of the names of its choices].
const places = [
  ["gear", "page_look", ["theme", "theme", "themeHint"], ["wallpaper", "wallpaper"], ["blur", "blur", "blurHint"]],
  ["gear", "page_look", ["dim", "dim", "dimHint"], ["icons", "icons", "iconsHint", ""]],
  ["gear", "page_layout", ["scale", "scale", "scaleHint"], ["layout", "layout", "layoutHint", ""]],
  ["gear", "page_layout", ["tiles", "tiles", "tilesHint", "tiles_"], ["status", "status", "statusHint", "status_"]],
  ["gear", "page_layout", ["apiState", "apiState", "apiStateHint", "apiState_"]],
  ["gear", "page_layout", ["preview", "preview", "previewHint", "preview_"]],
  ["gear", "page_layout", ["uptime", "availability", "availabilityHint", "attention_"]],
  ["gear", "page_layout", ["searchPlace", "searchTop", "searchHintPlace", "place_"]],
  [
    "gear",
    "page_layout",
    ["searchSize", "searchSize", "searchSizeHint", "search_"],
    ["hosts", "hosts", "hostsHint", ""],
  ],
  ["gear", "page_access", ["clock", "clock", "clockHint", "clock_"]],
  ["gear", "notificationSettings", ["attention", "attention", "attentionHint", "attention_"]],
  ["gear", "notificationSettings", ["news", "news", "newsHint", "attention_"]],
  ["gear", "updates", ["updates", "updatesShow", "updatesHint", "attention_"]],
  ["edit", "bookmarkSettings", ["bookmarks", "places", "", "links_"], ["linksView", "linksView", "", "links_"]],
  [
    "edit",
    "bookmarkSettings",
    ["linksAlign", "linksAlign", "", "side_"],
    ["menuOpens", "menuOpens", "", "menuOpens_"],
  ],
  ["gear", ["general", "globalChartView"], ["hostCharts", "chartView", "", { day: "lastDay", live: "chartLive" }]],
  ["gear", ["general", "globalChartView"], ["hostsEvery", "hostsEvery", "hostsEveryHint"]],
  ["edit", "hostsTitle", ["diskSpace", "diskSpace", "", "space_"]],
];
// Kept in the same file, but not a setting with a list of choices; the manual describes them in its own words.
const others = [
  "headerRow",
  "attentionAbout",
  "newsAbout",
  "dozzleLink",
  "updatesOf",
  "uptimeEvery",
  "uptimeRetries",
  "uptimeRetryEvery",
  "uptimeTimeout",
  "menuOrder",
  "linksKept",
  "styles",
  "style",
];

const files = {
  "appearance.json": ["the look and the layout", "wygląd i układ"],
  "edit-access.json": ["a hash of the edit password", "skrót hasła edycji"],
  "setup-code": [
    "a one-time local setup code (removed after configuring the edit password)",
    "jednorazowy lokalny kod konfiguracji (usuwany po ustawieniu hasła edycji)",
  ],
  "alerts.json": ["notifications", "powiadomienia"],
  "discovery-settings.json": ["application discovery settings", "ustawienia wykrywania aplikacji"],
  "discovery-state.json": [
    "discovery history, decisions and recovery archive",
    "historia wykrywania, decyzje i archiwum odzyskiwania",
  ],
  "alerts-state.json": ["what was already reported", "co już zostało zgłoszone"],
  "pages.json": ["pages for the family", "strony dla domowników"],
  "auto-backup.json": ["when the backup is made by itself", "kiedy kopia robi się sama"],
  "metrics.json": ["readings for the charts", "pomiary do wykresów"],
  "uptime.json": ["availability of applications and their breaks", "dostępność aplikacji i ich przerwy"],
  "updates.json": ["newer versions that were found", "znalezione nowsze wersje"],
  "news.json": ["breaks of hosts and sizes of disks", "przerwy hostów i zajętość dysków"],
  icons: ["pictures of linked pages and those from an import", "obrazki stron z linków i te z importu"],
  wallpapers: ["your own wallpapers", "własne tapety"],
  backups: ["backups made by themselves", "kopie zrobione automatycznie"],
  history: ["earlier versions of the files", "wcześniejsze wersje plików"],
};

function check() {
  const listed = places.flatMap(([, , ...items]) => items.map(([key]) => key));
  const missing = Object.keys(defaults).filter((key) => !listed.includes(key) && !others.includes(key));
  if (missing.length) fail(`describe the new setting in "places": ${missing.join(", ")}`);
  const gone = [...listed, ...others].filter((key) => !Object.hasOwn(defaults, key));
  if (gone.length) fail(`the program has no such setting any more: ${gone.join(", ")}`);
  const server = join(root, "src/spdpage/server");
  const written = readdirSync(server)
    .filter((name) => name.endsWith(".js") && !name.includes(".test."))
    .flatMap((name) => [...readFileSync(join(server, name), "utf8").matchAll(/join\(DATA_DIR, "([^"]+)"/g)])
    .map(([, name]) => name);
  const unknown = [...new Set(written)].filter((name) => !files[name]);
  if (unknown.length) fail(`describe the new file in "files": ${unknown.join(", ")}`);
  const unused = Object.keys(files).filter((name) => !written.includes(name));
  if (unused.length) fail(`the program does not write these any more: ${unused.join(", ")}`);
}

const code = (value) => `\`${value}\``;
const sentence = (value) => (/[.!?]$/.test(value) ? value : `${value}.`);

function makeParts(language) {
  const word = words[language];
  const text = (key) => said[language][key] ?? fail(`no text "${key}"`);
  // The name of a choice, in the words of the program.
  const nameOf = ([key, , , start], value) => {
    if (key === "theme") return themes.find(({ id }) => id === value)?.name ?? text(value);
    if (key === "wallpaper") return value === "theme" ? text("wallpaperTheme") : text(value.replace("builtin:", ""));
    if (key === "scale") return `${value}%`;
    if (key === "hostsEvery") return value ? `${value} ${word.seconds}` : text("everyUsual");
    if (choices[key]) return text(typeof start === "object" ? start[value] : `${start}${value}`);
    return `${value}${key === "dim" ? "%" : ""}`;
  };
  const valuesOf = (key) => {
    if (key === "theme") return [...themes.map(({ id }) => id), "classic"];
    if (key === "wallpaper") return ["theme", ...wallpapers.map((name) => `builtin:${name}`), "none"];
    return choices[key];
  };
  const line = (item) => {
    const [key, label, hint] = item;
    const values = valuesOf(key);
    const range =
      key === "scale" ? [scales[0], scales.at(-1)] : [key === "hostsEvery" ? 1 : 0, values ? 0 : limitOf(key)];
    return [
      `- **${text(label)}** (${code(key)}).`,
      hint && sentence(text(hint)),
      values
        ? `${word.choose}: ${values.map((value) => `${nameOf(item, value)} ${code(value)}`).join(", ")}.`
        : `${word.range} ${nameOf(item, range[0])} ${word.to} ${nameOf(item, range[1])}.`,
      sentence(`${word.first}: ${nameOf(item, defaults[key])}`),
      key === "hostsEvery" && word.chartSession,
    ]
      .filter(Boolean)
      .join(" ");
  };
  const pages = new Map();
  for (const [where, page, ...items] of places) {
    const title = [word[where], ...[page].flat().map(text)].join(" > ");
    pages.set(title, [...(pages.get(title) ?? []), ...items]);
  }
  const example = { theme: "orbit", icons: "glass" };
  const comments = {
    theme: [...valuesOf("theme"), word.own],
    wallpaper: ["theme", "config", "none", ...wallpapers.map((name) => `builtin:${name}`)],
    blur: [`0-${limitOf("blur")}`],
    dim: [`0-${limitOf("dim")}`],
  };
  return {
    themes: themes.map(({ name, mode }) => `- **${name}** (${word[mode]})`).join("\n"),
    example: [
      "```yaml",
      "spdpage:",
      ...["theme", "wallpaper", "blur", "dim", "icons", "layout", "bookmarks", "hosts"].map(
        (key) => `  ${key}: ${example[key] ?? defaults[key]} # ${(comments[key] ?? choices[key]).join(", ")}`,
      ),
      "```",
    ].join("\n"),
    settings: [...pages].map(([title, items]) => `### ${title}\n\n${items.map(line).join("\n")}`).join("\n\n"),
    files: [
      ...Object.entries(files).map(
        ([name, about]) =>
          `- ${code(name.includes(".") || name === "setup-code" ? name : `${name}/`)}: ${about[language === "pl" ? 1 : 0]}`,
      ),
      "",
      word.also,
    ].join("\n"),
  };
}

// The document with every part between <!-- from the program: name --> and <!-- end --> made anew.
export function filled(source, language) {
  check();
  const parts = makeParts(language);
  const used = new Set();
  const result = source.replace(
    /(<!-- from the program: ([a-z]+) -->\n)[\s\S]*?(<!-- end -->)/g,
    (whole, start, name, end) => {
      if (!parts[name]) fail(`no part "${name}"`);
      used.add(name);
      return `${start}\n${parts[name]}\n\n${end}`;
    },
  );
  const lost = Object.keys(parts).filter((name) => !used.has(name));
  if (lost.length) fail(`the ${language} manual has no place for: ${lost.join(", ")}`);
  return result;
}

export const manuals = { en: "docs/spdpage.md", pl: "docs/spdpage.pl.md" };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [language, path] of Object.entries(manuals)) writeFileSync(join(root, path), filled(read(path), language));
}
