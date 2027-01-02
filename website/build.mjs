// Builds the project page into site/dist from the documentation of this repository: node build.mjs
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { Marked } from "marked";

import { documentedCatalogueGroups, loadCatalogue, loadHomepageComparisons } from "./catalogue.mjs";
import { filled } from "./manual.mjs";
import { featureVariantName, featureVariants } from "./feature-shots.mjs";
import { highlights, notesOf, released } from "./notes.mjs";
import { alsoCalled, analytics, text, verification } from "./text.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const out = join(here, "dist");
const REPO = "https://github.com/spdpcbuild-dev/spdpage";
const COFFEE = "https://buymeacoffee.com/spdpc";
const SITE = "https://spdpcbuild-dev.github.io/spdpage/";
// The first one is what a visitor sees at the start.
const themes = [
  ["aurora", "Aurora", "aurora"],
  ["nebula", "Nebula", "nebula"],
  ["orbit", "Orbit", "planet"],
  ["glass", "Glass", "dawn"],
  ["sahara", "Sahara", "sahara"],
];
const read = (path) => readFileSync(join(root, path), "utf8");
const { version } = JSON.parse(read("package.json"));
const sourceBranch = process.env.SPDPAGE_SITE_BRANCH || "latest";
if (!["latest", "dev", "beta", "rc"].includes(sourceBranch)) throw new Error("Unsupported site source branch");
const catalogue = loadCatalogue(root, version);
const comparisons = loadHomepageComparisons(root, catalogue);
const imageTag = sourceBranch === "latest" ? "latest" : sourceBranch;
const sourceRef = encodeURIComponent(sourceBranch);

// The address changes with the content, so a browser never pairs a new page with old styles.
const stamp = (file) =>
  createHash("sha256")
    .update(readFileSync(join(here, file)))
    .digest("hex")
    .slice(0, 8);
const styles = `page.css?v=${stamp("page.css")}-${version}`;
const script = `page.js?v=${stamp("page.js")}`;
const homepage = read("HOMEPAGE_VERSION").trim().replace(/^v/, "");
const escape = (value) =>
  String(value).replace(/[&<>"]/g, (sign) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[sign]);
const plain = (value) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase();
const anchorOf = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\- _]/gu, "")
    .replace(/ /g, "-");
const suffix = (language) => (language === "pl" ? ".pl" : "");

// Width and height of a WebP file, so that the page does not jump while pictures load.
const sizes = new Map();
function sizeOf(path) {
  if (!sizes.has(path)) {
    const data = readFileSync(join(root, path));
    const kind = data.toString("latin1", 12, 16);
    let size;
    if (kind === "VP8X") size = [1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3)];
    else if (kind === "VP8L") {
      const bits = data.readUInt32LE(21);
      size = [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
    } else size = [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff];
    sizes.set(path, `width="${size[0]}" height="${size[1]}"`);
  }
  return sizes.get(path);
}
// A single lazy image with a theme-to-authentic-screenshot map. It has a real
// default source and dimensions for browsers without JavaScript.
function featureImage(up, image, alt, extra = "") {
  const variants = featureVariants(image, alt, themes, up, sizeOf);
  const initial = variants[themes[0][0]];
  return `<img ${extra}src="${escape(initial.src)}" alt="${escape(initial.alt)}" width="${initial.width}" height="${initial.height}" data-theme-shots="${escape(JSON.stringify(variants))}" loading="lazy">`;
}
// The day a source was last changed, for the map of the site. Unknown without the history of the repository.
function changed(...files) {
  try {
    return execFileSync("git", ["log", "-1", "--format=%cs", "--", ...files], { cwd: root, encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}
// The day a file came to the repository: for the description of a release, the day of that release.
function added(file) {
  try {
    const days = execFileSync("git", ["log", "--diff-filter=A", "--format=%cs", "--", file], {
      cwd: root,
      encoding: "utf8",
    });
    return days.trim().split("\n").at(-1);
  } catch {
    return "";
  }
}
const json = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
const bare = (html) => html.replace(/<[^>]+>/g, "");
const author = {
  "@type": "Organization",
  "@id": `${SITE}#author`,
  name: "SPD PC Build",
  url: "https://www.spdpcbuild.pl/",
  sameAs: ["https://github.com/spdpcbuild-dev", "https://www.facebook.com/spdpcbuild/"],
};

// --- the documentation
// Every docs/<name>.md with a Polish <name>.pl.md beside it gets a page by itself: "manual/" for spdpage.md, else its name.
const manuals = readdirSync(join(root, "docs"))
  .filter((name) => name.endsWith(".pl.md") && name !== "widget-catalogue.pl.md" && existsSync(join(root, "docs", name.replace(".pl.md", ".md"))))
  .map((name) => name.slice(0, -6))
  .sort((a, b) => (b === "spdpage") - (a === "spdpage") || a.localeCompare(b))
  .map((name) => ({ name, path: name === "spdpage" ? "manual/" : `${name}/` }));
function manualOf({ name }, language) {
  const file = `docs/${name}${suffix(language)}.md`;
  const [, title, body] = /^# ([^\n]+)\n([\s\S]*)$/m.exec(
    name === "spdpage" ? filled(read(file), language) : read(file),
  );
  const first = body.split(/\n\s*\n/).find((part) => /^\p{L}/u.test(part.trim())) ?? title;
  const words = first
    .trim()
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*]/g, "")
    .replace(/\s+/g, " ");
  const about = words.length > 160 ? `${words.slice(0, 157).replace(/\s+\S*$/, "")}…` : words;
  return { file, title, body, about };
}
const news = released(readdirSync(join(root, "docs/releases"))).map((number) => {
  const file = `docs/releases/${number}.md`;
  const source = read(file);
  const notes = { en: notesOf(source, "en"), pl: notesOf(source, "pl") };
  if (!notes.en || !notes.pl) throw new Error(`${file} must describe the release in both languages`);
  return { number, file, notes, day: added(file) };
});
// `place` is the address of the page being made, `from` the folder of its source.
function markdown(source, { language, from, up, prefix = "" }) {
  const home = language === "pl" ? `${up}pl/` : up;
  const link = (href) => {
    // The descriptions of releases name the documentation by its full address, at their own version.
    const [, own] = /^https:\/\/github\.com\/spdpcbuild-dev\/spdpage\/blob\/[^/]+\/(docs\/.+)$/.exec(href) ?? [];
    if (!own && /^(https?:|mailto:|#)/.test(href)) return href;
    const [path, hash] = (own ?? href).split("#");
    const file = own ? path : posix.normalize(posix.join(from, path));
    const tail = hash ? `#${hash}` : "";
    const [, widget, polish] = /^docs\/added-widgets\/([a-z]+)(\.pl)?\.md$/.exec(file) ?? [];
    if (widget) return `${polish ? `${up}pl/` : up}widgets/${widget}/${tail}`;
    if (/^docs\/added-widgets\/README(\.pl)?\.md$/.test(file)) return hash ? `${home}guide/${tail}` : `${home}#widgets`;
    const manual = manuals.find(({ name }) => file === `docs/${name}.md` || file === `docs/${name}.pl.md`);
    if (manual) return `${file.endsWith(".pl.md") ? `${up}pl/` : up}${manual.path}${tail}`;
    return `${REPO}/blob/${sourceRef}/${file}${tail}`;
  };
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth, text: words }) {
        return `<h${depth} id="${prefix}${anchorOf(words.replace(/[`*]/g, ""))}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link({ href, tokens }) {
        return `<a href="${escape(link(href))}">${this.parser.parseInline(tokens)}</a>`;
      },
      image({ href, text: alt }) {
        return `<img class="tile-shot" src="${up}img/widgets/${posix.basename(href)}" alt="${escape(text[language].shotOf(alt))}" ${sizeOf(posix.join(from, href))}>`;
      },
      code({ text: code }) {
        return `<div class="code"><button type="button" data-copy>${text[language].copy}</button><pre><code>${escape(code)}</code></pre></div>\n`;
      },
      table(token) {
        const row = (cells, tag) =>
          `<tr>${cells.map((cell) => `<${tag}>${this.parser.parseInline(cell.tokens)}</${tag}>`).join("")}</tr>`;
        return `<div class="table"><table><thead>${row(token.header, "th")}</thead><tbody>${token.rows
          .map((cells) => row(cells, "td"))
          .join("")}</tbody></table></div>\n`;
      },
    },
  });
  return marked.parse(source);
}

// Everything that stands in the header. A new manual in docs/ comes here by itself.
const sections = (t, language) => {
  const named = manuals.filter(({name}) => !["recommended-stack","widget-catalogue-maintenance","metric-history","quote-details"].includes(name)).map((manual) => [t.nav.manuals[manual.name] ?? manualOf(manual, language).title, manual.path]);
  return [
    [t.nav.widgets, "#widgets"],
    [t.recommendedStack, "recommended-stack/"],
    [t.nav.install, "#install"],
    ...named.slice(0, 1),
    [t.nav.guide, "guide/"],
    ...named.slice(1),
    [t.nav.news, "news/"],
    [t.nav.compare, "homepage/"],
    ["GitHub", REPO],
  ];
};

// --- pages
function page({ language, path, title, about, body, kind = "text", data = [], trail, lost }) {
  const t = text[language];
  const depth = path.split("/").filter(Boolean).length + (language === "pl" ? 1 : 0);
  const up = "../".repeat(depth) || "./";
  const home = language === "pl" ? `${up}pl/` : up;
  const other = language === "pl" ? `${up}${path}` : `${up}pl/${path}`;
  const tongues = `<div class="tongues" role="group" aria-label="${t.tongues}">${[
    ["en", "English", language === "en" ? "" : other],
    ["pl", "Polski", language === "pl" ? "" : other],
  ]
    .map(([code, name, to]) =>
      to
        ? `<a href="${to}" lang="${code}" hreflang="${code}" title="${name}" aria-label="${name}">${code.toUpperCase()}</a>`
        : `<span aria-current="true" title="${name}">${code.toUpperCase()}</span>`,
    )
    .join("")}</div>`;
  const own = `${SITE}${language === "pl" ? "pl/" : ""}${path}`;
  const absolute = SITE.replace(/^https:\/\/[^/]+/, "");
  // The page of a wrong address is shown at any depth, so its links are written in full.
  const at = lost ? absolute : up;
  const graph = trail
    ? [
        ...data,
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [[t.crumb, ""], ...trail].map(([name, to], index) => ({
            "@type": "ListItem",
            position: index + 1,
            name,
            item: `${SITE}${language === "pl" ? "pl/" : ""}${to}`,
          })),
        },
      ]
    : data;
  const links = lost
    ? '<meta name="robots" content="noindex">'
    : `<link rel="canonical" href="${own}">
<link rel="alternate" hreflang="en" href="${SITE}${path}">
<link rel="alternate" hreflang="pl" href="${SITE}pl/${path}">
<link rel="alternate" hreflang="x-default" href="${SITE}${path}">`;
  const html = `<!doctype html>
<html lang="${language}" data-theme="${themes[0][0]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(about)}">
${links}
<meta name="theme-color" content="#040e18">
<meta name="author" content="SPD PC Build">
<meta property="og:site_name" content="SPDpage">
<meta property="og:type" content="${kind === "article" ? "article" : "website"}">
<meta property="og:locale" content="${language === "pl" ? "pl_PL" : "en_US"}">
<meta property="og:locale:alternate" content="${language === "pl" ? "en_US" : "pl_PL"}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(about)}">
<meta property="og:image" content="${SITE}img/card${suffix(language)}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(`SPDpage. ${t.card}`)}">
<meta property="og:url" content="${own}">
<meta name="twitter:card" content="summary_large_image">
${verification && !path ? `<meta name="google-site-verification" content="${verification}">\n` : ""}<link rel="icon" href="${up}img/logo.svg" type="image/svg+xml">
<link rel="preload" href="${up}font/Manrope.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}${styles}">
<script>try{var s=localStorage.getItem("spdpage-theme");if(${JSON.stringify(themes.map(([id]) => id))}.includes(s))document.documentElement.dataset.theme=s}catch(e){}</script>
${graph.map(json).join("\n")}
</head>
<body class="${kind === "article" ? "text" : kind}">
<div class="sky" aria-hidden="true"></div>
<header class="top">
<a class="brand" href="${home}"><img src="${up}img/logo.svg" alt="" width="34" height="34"><span>SPDpage<small>${t.motto}</small></span></a>
${tongues}<button type="button" class="burger" aria-label="${t.nav.menu}" aria-expanded="false" aria-controls="menu"><i></i></button>
<nav id="menu" aria-label="${t.nav.menu}">${sections(t, language)
    .map(
      ([name, to]) =>
        `<a href="${to.startsWith("https:") ? to : home + to}"${to && to === path ? ' aria-current="page"' : ""}>${escape(name)}</a>`,
    )
    .join("")}</nav>
</header>
<main>
${body({ up, home, t })}
</main>
<footer>
<p><a href="${COFFEE}">${t.coffee}</a><a href="${REPO}">${t.code}</a><a href="${home}news/">${t.releases}</a><a href="${REPO}/issues">${t.issue}</a><a href="${home}homepage/">${t.compareLink}</a>${analytics ? `<button type="button" data-consent-again>${t.consent.again}</button>` : ""}</p>
<p>${escape(t.foot.replace("{homepage}", homepage))}</p>
<p class="by"><span>designed by <a href="https://www.spdweb.pl/" target="_blank" rel="noopener" aria-label="SPD web"><img src="${up}img/spd-web-logo.webp" width="20" height="20" alt="SPD web" loading="lazy"></a></span><span>v${version}</span></p>
</footer>
${
  analytics
    ? `<section class="consent" data-stream="${analytics}" aria-label="${t.consent.title}" hidden><h2>${t.consent.title}</h2><p>${t.consent.text}</p><div><button type="button" class="button" data-consent="yes">${t.consent.yes}</button><button type="button" class="button" data-consent="no">${t.consent.no}</button></div></section>`
    : ""
}
<script src="${up}${script}" defer></script>
</body>
</html>
`;
  if (lost) {
    writeFileSync(join(out, "404.html"), html.replaceAll("./", at));
    return;
  }
  const folder = join(out, language === "pl" ? "pl" : "", path);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "index.html"), html);
}

const compose = `services:
  spdpage:
    image: ghcr.io/spdpcbuild-dev/spdpage:${imageTag}
    container_name: spdpage
    restart: unless-stopped
    ports:
      - <b data-port>2233</b>:3000
    environment:
      SPDPAGE_ALLOWED_HOSTS: <b data-address>192.168.1.10</b>:<b data-port>2233</b>
    volumes:
      - ./config:/app/config`;
const copyable = (t, code) =>
  `<div class="code"><button type="button" data-copy>${t.copy}</button><pre><code>${code}</code></pre></div>`;

// What the newest release has brought, from its description.
function latest(language, base, t) {
  const [{ number, notes } = {}] = news;
  const list = number ? highlights(notes[language]) : [];
  if (!list.length) return "";
  return `<section class="fresh"><h2>${t.freshH(number)}</h2><ul>${list
    .map((line) => `<li>${new Marked().parseInline(line)}</li>`)
    .join("")}</ul><p class="actions"><a class="button" href="${base}news/">${t.freshAll}</a></p></section>
`;
}

function home(language, groups) {
  const count = groups.reduce((sum, { items }) => sum + items.length, 0);
  return ({ up, home: base, t }) => `<section class="hero">
<h1>${t.h1}</h1>
<p class="lede">${t.lede.replace("SPDpage 1.0.7", `SPDpage ${version}`)}</p>
<p class="actions"><a class="button main" href="#install">${t.install}</a><a class="button" href="#widgets">${t.see}</a></p>
</section>
<section class="stage" aria-label="${t.themes}">
<p id="pick">${t.pick}</p>
<div class="themes" role="group" aria-labelledby="pick">${themes
    .map(
      ([id, name, wallpaper]) =>
        `<button type="button" data-theme-id="${id}" aria-pressed="${id === themes[0][0]}"><img src="${up}img/wallpapers/${wallpaper}-thumb.webp" alt="" width="96" height="60">${name}</button>`,
    )
    .join("")}</div>
<div class="shots">${themes
    .map(
      ([id, name], i) =>
        `<div class="shot" data-for="${id}"><img src="${up}img/shots/desktop-${id}${language === "pl" ? "-pl" : ""}.webp" alt="${escape(t.shot(name))}" width="1440" height="1000"${i ? ' loading="lazy"' : ""}><img src="${up}img/shots/mobile-${id}${language === "pl" ? "-pl" : ""}.webp" alt="${escape(t.phone(name))}" width="780" height="1688" loading="lazy"></div>`,
    )
    .join("")}</div>
</section>
<section id="widgets" class="finder">
<h2>${t.widgets}</h2>
<p class="lede">${t.catalogueLede(count, version)}</p>
<form role="search" class="catalogue-form" onsubmit="return false">
<div class="field"><label for="widget-category">${t.widgetCategory}</label><select id="widget-category">
<option value="">${t.allCategories}</option>${groups.map(({name,id})=>`<option value="${id}">${escape(name)}</option>`).join("")}</select></div>
<div class="field"><label for="find">${t.widgetSearch}</label><input type="search" id="find" placeholder="${escape(t.search)}" autocomplete="off" spellcheck="false"></div>
<button type="button" class="button" data-clear>${t.clear}</button>
</form>
<p class="found" role="status" data-one="${escape(t.count(1))}" data-many="${escape(t.count(987))}">${t.count(count)}</p>
<ul class="wall">${groups.flatMap(({name:group,items,id})=>items.map(item=>{
  const words = value => escape(plain(value).replace(/[^\p{L}\p{N}.+]+/gu, " ").trim());
  return `<li data-group="${id}" data-name="${words(`${item.name} ${item.id} ${alsoCalled[item.type] ?? ""}`)}" data-about="${words(item.about)}" data-text="${words(group)}"><a href="${base}widgets/${item.id}/">${catalogueImage(item,"standard",language,up,t)}
  <h3>${escape(item.name)}</h3><p>${escape(item.about)}</p><small>${escape(group)}${item.views.extended ? ` · ${t.kinds.extended}` : ""}</small></a></li>`;
})).join("")}</ul>
<p class="none" hidden>${t.noCatalogueResults}</p>
<p class="edit"><a href="${REPO}/blob/${sourceRef}/docs/widget-catalogue${suffix(language)}.md">${t.completeCatalogue}</a></p>
</section>
${t.show
  .map(
    ({ h, p, img, alt, at }, i) =>
      `<section class="show" data-side="${i % 2 ? "left" : "right"}"><div><h2>${h}</h2><p>${p}</p></div><div class="crop" data-at="${at}">${featureImage(up, img, alt)}</div></section>`,
  )
  .join("\n")}
${latest(language, base, t)}<section class="more"><h2>${t.moreH}</h2><dl>${t.more.map(([h, p]) => `<div><dt>${h}</dt><dd>${p}</dd></div>`).join("")}</dl></section>
<section id="install" class="install">
<h2>${t.installH}</h2>
<p class="lede">${t.installLede}</p>
<div class="inputs"><label>${t.address}<input id="address" value="192.168.1.10" inputmode="url" autocomplete="off" spellcheck="false"></label><label>${t.port}<input id="port" value="2233" inputmode="numeric" maxlength="5" autocomplete="off"></label></div>
<ol>
<li><h3>${t.step1}</h3>${copyable(t, compose)}<p>${t.portainer}</p></li>
<li><h3>${t.step2}</h3>${copyable(t, "docker compose up -d")}</li>
<li><h3>${t.step3}</h3><p><code>http://<b data-address>192.168.1.10</b>:<b data-port>2233</b></code> ${t.step3b}</p></li>
</ol>
<div class="from"><h3>${t.fromH}</h3><p>${t.from}</p>${copyable(t, `image: ghcr.io/spdpcbuild-dev/spdpage:${imageTag}`)}<p><a href="${REPO}/blob/${sourceRef}/README${suffix(language)}.md#${language === "pl" ? "instalacja" : "install"}">${t.full}</a></p><p><a href="${base}homepage/">${t.compareLink}</a></p></div>
</section>
<section class="faq"><h2>${t.faqH}</h2>${t.faq
    .map(([q, a]) => `<div><h3>${q}</h3><p>${a.replace("{compare}", `${base}homepage/`)}</p></div>`)
    .join("")}</section>`;
}

function catalogueImage(item, view, language, up, t) {
  const upstream = view === "homepage";
  const variants = upstream ? comparisons[item.id][language] : item.views[view][language];
  const data = Object.fromEntries(themes.map(([id])=>{
    const {mode} = JSON.parse(read(`public/spdpage/themes/${id}/theme.json`));
    const selected = variants[mode];
    return [id,{src:`${up}img/${upstream ? "comparison" : "catalogue"}/${selected.file}`,width:selected.width,height:selected.height,alt:upstream ? `Homepage ${homepage} · ${item.name}` : t.shotOf(item.name)}];
  }));
  const initial = data[themes[0][0]];
  return `<img class="catalogue-shot" src="${escape(initial.src)}" alt="${escape(initial.alt)}" width="${initial.width}" height="${initial.height}" data-catalogue-shots="${escape(JSON.stringify(data))}" loading="lazy">`;
}

function widgetPage(language, group, item) {
  const file = `docs/added-widgets/${item.type}${suffix(language)}.md`;
  const exists = existsSync(join(root,file));
  const source = exists ? read(file).replace(/^[\s\S]*?\n# [^\n]+\n/, "").replace(/^!\[[^\n]*\]\([^\n]*\)\s*$/m, "") : "";
  return ({up, home:base,t}) => `<article class="doc">
<p class="crumb"><a href="${base}#widgets">${t.back}</a></p>
<h1>${escape(item.name)}</h1><p class="lede">${escape(item.about)}</p>
<p class="muted">${t.fixtureCaption(version)}</p>
<div class="catalogue-views">
<h2>${t.standardView}</h2>${catalogueImage(item,"standard",language,up,t)}
${item.views.extended ? `<h2>${t.extendedView}</h2>${catalogueImage(item,"extended",language,up,t)}` : ""}
</div>
${comparisons[item.id] ? `<section class="catalogue-comparison"><h2>${t.compareOriginal(homepage)}</h2><p class="muted">${t.compareFixture}</p>${catalogueImage(item,"homepage",language,up,t)}</section>` : ""}
${exists ? markdown(source,{language,from:"docs/added-widgets",up}) : `<p><a href="https://gethomepage.dev/widgets/services/${escape(item.page)}/">${t.widgetSetupLink}</a></p><p><a href="${base}guide/">${t.guideTitle}</a></p>`}
<p class="edit"><a href="${REPO}/blob/${sourceRef}/${exists ? file : `docs/widget-catalogue${suffix(language)}.md`}">${t.edit}</a></p></article>
<aside class="near"><h2>${t.group}: ${escape(group.name)}</h2><ul>${group.items.map(other=>other===item ? `<li aria-current="page">${escape(other.name)}</li>` : `<li><a href="../${other.id}/">${escape(other.name)}</a></li>`).join("")}</ul></aside>`;
}

// For those who look for Homepage with an editor.
function comparePage(groups, language) {
  const items = groups.flatMap(group => group.items);
  const count = items.length;
  const extended = items.filter(item => item.views.extended).length;
  return ({ up, home: base, t }) => {
    const c = t.compare;
    return `<article class="doc"><h1>${c.h1}</h1>
<p class="lede">${c.lede}</p>
${featureImage(up, t.show[0].img, t.show[0].alt, 'class="tile-shot" ')}
<div class="table"><table><thead><tr>${c.head.map((cell) => `<th>${cell}</th>`).join("")}</tr></thead><tbody>${c.rows
      .map(
        ([name, ...cells]) =>
          `<tr><th scope="row">${name}</th>${cells.map((cell) => `<td>${cell.replace("{n}", count).replace("{extended}", extended)}</td>`).join("")}</tr>`,
      )
      .join("")}</tbody></table></div>
${Object.keys(comparisons).length ? `<h2>${t.compareGallery}</h2><p class="lede">${t.compareGalleryText(Object.keys(comparisons).length,homepage)}</p><div class="comparison-grid">${["checkmk","netdata","peanut","qbittorrent","sonarr","uptimekuma"].map(id=>items.find(item=>item.id===id)).filter(item=>item && comparisons[item.id]).map(item=>`<section class="comparison-item"><h3><a href="${base}widgets/${item.id}/">${escape(item.name)}</a></h3><div class="comparison-pair"><div><h4>Homepage ${homepage}</h4>${catalogueImage(item,"homepage",language,up,t)}</div><div><h4>SPDpage · ${t.standardView}</h4>${catalogueImage(item,"standard",language,up,t)}</div></div></section>`).join("")}</div>` : ""}
<h2>${c.moveH}</h2><ol>${c.move.map((step) => `<li>${step}</li>`).join("")}</ol>
${copyable(t, `image: ghcr.io/spdpcbuild-dev/spdpage:${imageTag}`)}
<h2>${c.backH}</h2><p>${c.back.replace("{guide}", `${base}guide/`)}</p>
<h2>${c.stayH}</h2><p>${c.stay}</p>
<p class="edit">${c.foot.replace("{homepage}", homepage)}</p>
<p class="actions"><a class="button main" href="${base}#install">${t.install}</a><a class="button" href="${base}#widgets">${t.see}</a></p></article>`;
  };
}

// The other pages of the documentation, beside each of them.
const beside = (language, base, t, here) =>
  `<aside class="near"><h2>${t.docsH}</h2><ul>${[
    [manualOf(manuals[0], language).title, manuals[0].path],
    [t.guideTitle, "guide/"],
    ...manuals.slice(1).map((manual) => [manualOf(manual, language).title, manual.path]),
    [t.releases, "news/"],
  ]
    .map(([name, path]) =>
      path === here
        ? `<li aria-current="page">${escape(name)}</li>`
        : `<li><a href="${base}${path}">${escape(name)}</a></li>`,
    )
    .join("")}</ul></aside>`;
const contents = (items, t) =>
  `<nav class="contents" aria-label="${t.contents}"><ul>${items.map(([name, id]) => `<li><a href="#${id}">${escape(name)}</a></li>`).join("")}</ul></nav>`;

const docPage =
  (language, source, title, file, path) =>
  ({ up, home: base, t }) => {
    const parts = [...source.replace(/```[\s\S]*?```/g, "").matchAll(/^## (.+)$/gm)].map(([, name]) => [
      name,
      anchorOf(name),
    ]);
    return `<article class="doc"><h1>${escape(title)}</h1>
${parts.length > 5 ? contents(parts, t) : ""}
${markdown(source, { language, from: posix.dirname(file), up })}
<p class="edit"><a href="${REPO}/blob/${sourceRef}/${file}">${t.edit}</a></p></article>
${beside(language, base, t, path)}`;
  };

const newsPage =
  (language) =>
  ({ up, home: base, t }) => {
    const date = new Intl.DateTimeFormat(language === "pl" ? "pl-PL" : "en-GB", { dateStyle: "long", timeZone: "UTC" });
    return `<article class="doc"><h1>${t.releases}</h1>
<p class="lede">${t.newsLede}</p>
${contents(
  news.map(({ number }) => [number, `v${number}`]),
  t,
)}
${news
  .map(
    ({ number, notes, day }) =>
      `<h2 id="v${number}">${number}${day ? ` <time datetime="${day}">${date.format(new Date(day))}</time>` : ""}</h2>
${markdown(notes[language], { language, from: "docs/releases", up, prefix: `v${number}-` })}`,
  )
  .join("\n")}
<p class="edit"><a href="${REPO}/releases">${t.newsAll}</a></p></article>
${beside(language, base, t, "news/")}`;
  };

// --- files
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "img/shots"), { recursive: true });
cpSync(join(root, "docs/added-widgets/images"), join(out, "img/widgets"), { recursive: true });
cpSync(join(root, "docs/widget-catalogue-images"), join(out, "img/catalogue"), { recursive: true, filter: path => !path.endsWith("manifest.json") });
mkdirSync(join(out,"img/comparison"), {recursive:true});
for (const variant of Object.values(comparisons)) for (const versions of Object.values(variant)) for (const image of Object.values(versions)) {
  cpSync(join(root,image.path),join(out,"img/comparison",image.file));
}
cpSync(join(root, "public/spdpage/wallpapers"), join(out, "img/wallpapers"), { recursive: true });
cpSync(join(root, "public/spdpage/logo.svg"), join(out, "img/logo.svg"));
for (const card of ["card.jpg", "card.pl.jpg"]) cpSync(join(here, card), join(out, "img", card));
cpSync(join(root, "src/styles/font/Manrope.woff2"), join(out, "font/Manrope.woff2"));
for (const name of new Set([
  ...themes.flatMap(([id]) => [`desktop-${id}`, `mobile-${id}`, `desktop-${id}-pl`, `mobile-${id}-pl`]),
  ...text.en.show.flatMap(({ img }) => themes.map(([id]) => featureVariantName(img, id))),
  ...text.pl.show.flatMap(({ img }) => themes.map(([id]) => featureVariantName(img, id))),
])) {
  cpSync(join(root, `docs/screenshots/${name}.webp`), join(out, `img/shots/${name}.webp`));
}
cpSync(join(here, "spd-web-logo.webp"), join(out, "img/spd-web-logo.webp"));
cpSync(join(here, "page.js"), join(out, "page.js"));
// The colours are those of the themes themselves.
const colours = themes
  .map(([id, , wallpaper]) => {
    const css = read(`public/spdpage/themes/${id}/theme.css`).replace(/\/\*[\s\S]*?\*\//g, "");
    const { mode } = JSON.parse(read(`public/spdpage/themes/${id}/theme.json`));
    return css.replace(
      ":root {",
      `html[data-theme="${id}"] {\n  color-scheme: ${mode};\n  --wide: url(img/wallpapers/${wallpaper}.webp);\n  --tall: url(img/wallpapers/${wallpaper}-portrait.webp);`,
    );
  })
  .join("");
writeFileSync(join(out, "page.css"), colours + readFileSync(join(here, "page.css"), "utf8"));
writeFileSync(join(out, ".nojekyll"), "");

const paths = new Map([["", ["website/text.mjs", "docs/widget-catalogue.json", "docs/releases", "package.json"]]]);
const article = (language, title, about, path, files) => ({
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: title,
  description: about,
  inLanguage: language,
  url: `${SITE}${language === "pl" ? "pl/" : ""}${path}`,
  ...(changed(...files) && { dateModified: changed(...files) }),
  isPartOf: { "@id": `${SITE}#website` },
  about: { "@id": `${SITE}#app` },
  author,
});
for (const language of ["en", "pl"]) {
  const t = text[language];
  const groups = documentedCatalogueGroups(root, catalogue, language);
  const count = groups.reduce((sum, { items }) => sum + items.length, 0);
  page({
    language,
    path: "",
    title: t.title,
    about: t.about,
    body: home(language, groups),
    kind: "front",
    data: [
      {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            "@id": `${SITE}#website`,
            name: "SPDpage",
            url: SITE,
            inLanguage: ["en", "pl"],
            publisher: { "@id": author["@id"] },
          },
          {
            "@type": "SoftwareApplication",
            "@id": `${SITE}#app`,
            name: "SPDpage",
            description: t.about,
            url: `${SITE}${language === "pl" ? "pl/" : ""}`,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Linux, Docker (amd64, arm64)",
            softwareVersion: version,
            license: "https://www.gnu.org/licenses/gpl-3.0.html",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            downloadUrl: sourceBranch === "latest" ? `${REPO}/releases/latest` : `${REPO}/tree/${sourceRef}`,
            releaseNotes: `${SITE}${language === "pl" ? "pl/" : ""}news/`,
            softwareHelp: `${SITE}${language === "pl" ? "pl/" : ""}manual/`,
            screenshot: themes.map(([id]) => `${SITE}img/shots/desktop-${id}${language === "pl" ? "-pl" : ""}.webp`),
            featureList: [...t.show.map(({ h }) => h), ...t.more.map(([h]) => h)],
            author: { "@id": author["@id"] },
          },
          author,
        ],
      },
    ],
  });
  const compared = ["website/text.mjs"];
  paths.set("homepage/", compared);
  page({
    language,
    path: "homepage/",
    title: t.compare.title,
    about: t.compare.about,
    body: comparePage(groups, language),
    kind: "article",
    trail: [[t.compare.h1, "homepage/"]],
    data: [article(language, t.compare.h1, t.compare.about, "homepage/", compared)],
  });
  for (const group of groups) {
    for (const item of group.items.filter(({ type }) => type)) {
      const path = `widgets/${item.type}/`;
      const files = ["docs/widget-catalogue.json", `docs/added-widgets/${item.type}${suffix(language)}.md`].filter(file => existsSync(join(root,file)));
      if (language === "en") paths.set(path, files);
      const about = t.widgetAbout(item.name, item.about);
      page({
        language,
        path,
        title: t.widgetTitle(item.name),
        about,
        body: widgetPage(language, group, item),
        kind: "article",
        trail: [[item.name, path]],
        data: [
          {
            ...article(language, t.widgetTitle(item.name).split(" | ")[0], about, path, files),
            image: `${SITE}img/catalogue/${item.views.standard[language].dark.file}`,
          },
        ],
      });
    }
  }
  const list = `docs/added-widgets/README${suffix(language)}.md`;
  const start = language === "pl" ? "## Jak dodać widget" : "## How to add a widget";
  const guide = read(list).slice(read(list).indexOf(start)).split(/^---$/m)[0];
  page({
    language,
    path: "guide/",
    title: t.guidePage,
    about: t.guideAbout,
    kind: "article",
    trail: [[t.guideTitle, "guide/"]],
    body: docPage(language, guide, t.guideTitle, list, "guide/"),
  });
  for (const manual of manuals) {
    const { path, name } = manual;
    const { file, title, body, about } = manualOf(manual, language);
    if (language === "en") paths.set(path, [file]);
    const known = t.manuals[name];
    page({
      language,
      path,
      title: known?.title ?? (title.includes("SPDpage") ? title : `${title} | SPDpage`),
      about: known?.about ?? about,
      kind: "article",
      trail: [[title, path]],
      data: [article(language, title, known?.about ?? about, path, [file])],
      body: docPage(language, body, title, file, path),
    });
  }
  page({
    language,
    path: "news/",
    title: t.newsTitle,
    about: t.newsAbout(news[0].number),
    kind: "article",
    trail: [[t.releases, "news/"]],
    body: newsPage(language),
  });
}
paths.set("guide/", ["docs/added-widgets/README.md"]).set("news/", ["docs/releases"]);
page({
  language: "en",
  path: "",
  title: `${text.en.lost} | SPDpage`,
  about: text.en.lostText,
  lost: true,
  body: ({ t }) =>
    `<section class="hero lost"><h1>${t.lost}</h1><p class="lede">${t.lostText}</p><p class="actions"><a class="button main" href="./">${t.lostLink}</a></p><p class="lede" lang="pl">${text.pl.lost}. ${text.pl.lostText}</p><p class="actions"><a class="button" lang="pl" href="./pl/">${text.pl.lostLink}</a></p></section>`,
});
const place = (path, language) => `${SITE}${language === "pl" ? "pl/" : ""}${path}`;
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[
    ...paths,
  ]
    .flatMap(([path, files]) =>
      ["en", "pl"].map((language) => {
        const day = changed(...files.map((file) => (language === "pl" ? file.replace(/\.md$/, ".pl.md") : file)));
        return `<url><loc>${place(path, language)}</loc>${day && `<lastmod>${day}</lastmod>`}${[
          ["en", "en"],
          ["pl", "pl"],
          ["x-default", "en"],
        ]
          .map(([code, of]) => `<xhtml:link rel="alternate" hreflang="${code}" href="${place(path, of)}"/>`)
          .join("")}</url>`;
      }),
    )
    .join("\n")}\n</urlset>\n`,
);
// Tells Bing and others at once what is new; see the workflow. The key only shows that the page is ours.
const key = createHash("sha256").update(SITE).digest("hex").slice(0, 32);
writeFileSync(join(out, `${key}.txt`), key);
writeFileSync(
  join(here, "indexnow.json"),
  JSON.stringify({
    host: new URL(SITE).host,
    key,
    keyLocation: `${SITE}${key}.txt`,
    urlList: [...paths.keys()].flatMap((path) => ["en", "pl"].map((language) => place(path, language))),
  }),
);
if (!existsSync(join(out, "index.html"))) throw new Error("nothing was built");
console.log(
  `SPDpage ${version}: ${paths.size * 2} pages, ${readdirSync(join(out, "img/catalogue")).length} catalogue pictures`,
);
