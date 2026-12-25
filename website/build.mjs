// Builds the project page into site/dist from the documentation of this repository: node build.mjs
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { Marked } from "marked";

import { alsoCalled, text } from "./text.mjs";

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

// --- the documentation
// The groups and the lines about each widget stand in the tables of the list.
function listOf(language) {
  const source = read(`docs/added-widgets/README${suffix(language)}.md`);
  return source
    .split(/^## /m)
    .slice(1)
    .map((part) => ({
      name: part.slice(0, part.indexOf("\n")).trim(),
      items: [...part.matchAll(/^\| \[([^\]]+)\]\(([^)]+)\)\s*\|(.+)\|$/gm)].map(([, name, href, rest]) => {
        const cells = rest.split("|").map((cell) => cell.trim());
        const [, type] = /^([a-z]+)(?:\.pl)?\.md$/.exec(href) ?? [];
        return type
          ? { type, name, kind: cells[0] === text[language].kinds.new ? "new" : "extended", about: cells[1] }
          : { name, about: cells[0], href };
      }),
    }))
    .filter(({ items }) => items.length > 0);
}

// `place` is the address of the page being made, `from` the folder of its source.
function markdown(source, { language, from, up }) {
  const home = language === "pl" ? `${up}pl/` : up;
  const link = (href) => {
    if (/^(https?:|mailto:|#)/.test(href)) return href;
    const [path, hash] = href.split("#");
    const file = posix.normalize(posix.join(from, path));
    const tail = hash ? `#${hash}` : "";
    const [, widget, polish] = /^docs\/added-widgets\/([a-z]+)(\.pl)?\.md$/.exec(file) ?? [];
    if (widget) return `${polish ? `${up}pl/` : up}widgets/${widget}/${tail}`;
    if (/^docs\/added-widgets\/README(\.pl)?\.md$/.test(file)) return hash ? `${home}guide/${tail}` : `${home}#widgets`;
    if (/^docs\/integrations(\.pl)?\.md$/.test(file)) return `${home}integrations/${tail}`;
    return `${REPO}/blob/latest/${file}${tail}`;
  };
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth, text: words }) {
        return `<h${depth} id="${anchorOf(words.replace(/[`*]/g, ""))}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link({ href, tokens }) {
        return `<a href="${escape(link(href))}">${this.parser.parseInline(tokens)}</a>`;
      },
      image({ href, text: alt }) {
        return `<img class="tile-shot" src="${up}img/widgets/${posix.basename(href)}" alt="${escape(alt)}">`;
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

// --- pages
function page({ language, path, title, about, body, kind = "text" }) {
  const t = text[language];
  const depth = path.split("/").filter(Boolean).length + (language === "pl" ? 1 : 0);
  const up = "../".repeat(depth) || "./";
  const home = language === "pl" ? `${up}pl/` : up;
  const other = language === "pl" ? `${up}${path}` : `${up}pl/${path}`;
  const own = `${SITE}${language === "pl" ? "pl/" : ""}${path}`;
  const html = `<!doctype html>
<html lang="${language}" data-theme="${themes[0][0]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(about)}">
<link rel="canonical" href="${own}">
<link rel="alternate" hreflang="en" href="${SITE}${path}">
<link rel="alternate" hreflang="pl" href="${SITE}pl/${path}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(about)}">
<meta property="og:image" content="${SITE}img/card.webp">
<meta property="og:url" content="${own}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${up}img/logo.svg" type="image/svg+xml">
<link rel="preload" href="${up}font/Manrope.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}${styles}">
<script>try{var s=localStorage.getItem("spdpage-theme");if(${JSON.stringify(themes.map(([id]) => id))}.includes(s))document.documentElement.dataset.theme=s}catch(e){}</script>
</head>
<body class="${kind}">
<div class="sky" aria-hidden="true"></div>
<header class="top">
<a class="brand" href="${home}"><img src="${up}img/logo.svg" alt="" width="34" height="34">SPDpage</a>
<nav><a href="${home}#widgets">${t.nav.widgets}</a><a href="${home}#install">${t.nav.install}</a><a href="${home}guide/">${t.nav.guide}</a><a href="${REPO}">GitHub</a></nav><a class="tongue" href="${other}" lang="${language === "pl" ? "en" : "pl"}" hreflang="${language === "pl" ? "en" : "pl"}">${t.other}</a>
</header>
<main>
${body({ up, home, t })}
</main>
<footer>
<p><a href="${COFFEE}">${t.coffee}</a><a href="${REPO}">${t.code}</a><a href="${REPO}/releases">${t.releases}</a><a href="${REPO}/issues">${t.issue}</a></p>
<p>${escape(t.foot.replace("{homepage}", homepage))}</p>
<p class="by"><span>designed by <a href="https://www.spdweb.pl/" target="_blank" rel="noopener" aria-label="SPD web"><img src="${up}img/spd-web-logo.webp" width="20" height="20" alt="SPD web" loading="lazy"></a></span><span>v${version}</span></p>
</footer>
<script src="${up}${script}" defer></script>
</body>
</html>
`;
  const folder = join(out, language === "pl" ? "pl" : "", path);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "index.html"), html);
}

const compose = `services:
  spdpage:
    image: ghcr.io/spdpcbuild-dev/spdpage:latest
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

function home(language, groups) {
  const count = groups.reduce((sum, { items }) => sum + items.length, 0);
  return ({ up, home: base, t }) => `<section class="hero">
<h1>${t.h1}</h1>
<p class="lede">${t.lede}</p>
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
        `<div class="shot" data-for="${id}"><img src="${up}img/shots/desktop-${id}.webp" alt="${escape(t.shot(name))}" width="1440" height="1000"${i ? ' loading="lazy"' : ""}><img src="${up}img/shots/mobile-${id}.webp" alt="${escape(t.phone(name))}" width="780" height="1688" loading="lazy"></div>`,
    )
    .join("")}</div>
</section>
<section id="widgets" class="finder">
<h2>${t.widgets}</h2>
<p class="lede">${t.widgetsLede(count)}</p>
<form role="search" onsubmit="return false">
<div class="field"><input type="search" id="find" placeholder="${escape(t.search)}" aria-label="${escape(t.widgets)}" autocomplete="off" spellcheck="false"></div>
<div class="filters" role="group" aria-label="${escape(t.widgets)}"><button type="button" data-group="" aria-pressed="true">${t.all}</button>${groups
    .map(({ name }, i) => `<button type="button" data-group="${i}" aria-pressed="false">${escape(name)}</button>`)
    .join("")}</div>
</form>
<p class="found" role="status" data-one="${escape(t.count(1))}" data-many="${escape(t.count(987))}">${t.count(count)}</p>
<ul class="wall">${groups
    .flatMap(({ name: group, items }, i) =>
      items.map((item) => {
        const page_ = item.type ? read(`docs/added-widgets/${item.type}${suffix(language)}.md`) : "";
        const words = (value) =>
          escape(
            plain(value)
              .replace(/[^\p{L}\p{N}.+]+/gu, " ")
              .trim(),
          );
        const prose = page_.replace(/```[\s\S]*?```/g, " ").replace(/\]\([^)]*\)/g, "] ");
        const href = item.type ? `${base}widgets/${item.type}/` : `${base}integrations/#${item.href.split("#")[1]}`;
        return `<li data-group="${i}" data-name="${words(`${item.name} ${alsoCalled[item.type] ?? ""}`)}" data-about="${words(item.about)}" data-text="${words([...new Set(plain(`${prose} ${group}`).split(/[^\p{L}\p{N}]+/u))].join(" "))}"><a href="${href}">${
          item.type ? `<img src="${up}img/widgets/${item.type}${suffix(language)}.webp" alt="" loading="lazy">` : ""
        }<h3>${escape(item.name)}</h3><p>${escape(item.about)}</p>${item.type === undefined || item.kind === "new" ? "" : `<small>${t.kinds.extended}</small>`}</a></li>`;
      }),
    )
    .join("")}</ul>
<p class="none" hidden>${t.none} <a href="https://gethomepage.dev/widgets/">${t.noneLink}</a>. <button type="button" class="button" data-clear>${t.clear}</button></p>
</section>
${t.show
  .map(
    ({ h, p, img, at }, i) =>
      `<section class="show" data-side="${i % 2 ? "left" : "right"}"><div><h2>${h}</h2><p>${p}</p></div><div class="crop" data-at="${at}"><img src="${up}img/shots/${img}.webp" alt="" loading="lazy"></div></section>`,
  )
  .join("\n")}
<section class="more"><h2>${t.moreH}</h2><dl>${t.more.map(([h, p]) => `<div><dt>${h}</dt><dd>${p}</dd></div>`).join("")}</dl></section>
<section id="install" class="install">
<h2>${t.installH}</h2>
<p class="lede">${t.installLede}</p>
<div class="inputs"><label>${t.address}<input id="address" value="192.168.1.10" inputmode="url" autocomplete="off" spellcheck="false"></label><label>${t.port}<input id="port" value="2233" inputmode="numeric" maxlength="5" autocomplete="off"></label></div>
<ol>
<li><h3>${t.step1}</h3>${copyable(t, compose)}<p>${t.portainer}</p></li>
<li><h3>${t.step2}</h3>${copyable(t, "docker compose up -d")}</li>
<li><h3>${t.step3}</h3><p><code>http://<b data-address>192.168.1.10</b>:<b data-port>2233</b></code> ${t.step3b}</p></li>
</ol>
<div class="from"><h3>${t.fromH}</h3><p>${t.from}</p>${copyable(t, "image: ghcr.io/spdpcbuild-dev/spdpage:latest")}<p><a href="${REPO}/blob/latest/README${suffix(language)}.md#${language === "pl" ? "instalacja" : "install"}">${t.full}</a></p></div>
</section>`;
}

function widgetPage(language, group, item) {
  const file = `docs/added-widgets/${item.type}${suffix(language)}.md`;
  // The first lines are the choice of the language and the title, which this page has already.
  const source = read(file).replace(/^[\s\S]*?\n# [^\n]+\n/, "");
  return ({ up, home: base, t }) => `<article class="doc">
<p class="crumb"><a href="${base}#widgets">${t.back}</a></p>
<h1>${escape(item.name)}</h1>
${markdown(source, { language, from: "docs/added-widgets", up })}
<p class="edit"><a href="${REPO}/blob/latest/${file}">${t.edit}</a></p>
</article>
<aside class="near"><h2>${t.group}: ${escape(group.name)}</h2><ul>${group.items
    .map((other) =>
      other === item
        ? `<li aria-current="page">${escape(other.name)}</li>`
        : `<li><a href="../${other.type}/">${escape(other.name)}</a></li>`,
    )
    .join("")}</ul></aside>`;
}

const docPage =
  (language, source, title, file) =>
  ({ up, t }) =>
    `<article class="doc"><h1>${escape(title)}</h1>
${markdown(source, { language, from: posix.dirname(file), up })}
<p class="edit"><a href="${REPO}/blob/latest/${file}">${t.edit}</a></p></article>`;

// --- files
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "img/shots"), { recursive: true });
cpSync(join(root, "docs/added-widgets/images"), join(out, "img/widgets"), { recursive: true });
cpSync(join(root, "public/spdpage/wallpapers"), join(out, "img/wallpapers"), { recursive: true });
cpSync(join(root, "public/spdpage/logo.svg"), join(out, "img/logo.svg"));
cpSync(join(root, "docs/screenshots/desktop-aurora.webp"), join(out, "img/card.webp"));
cpSync(join(root, "src/styles/font/Manrope.woff2"), join(out, "font/Manrope.woff2"));
for (const name of [
  ...themes.flatMap(([id]) => [`desktop-${id}`, `mobile-${id}`]),
  ...text.en.show.map(({ img }) => img),
]) {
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

const paths = [""];
for (const language of ["en", "pl"]) {
  const t = text[language];
  const groups = listOf(language);
  page({ language, path: "", title: t.title, about: t.about, body: home(language, groups), kind: "front" });
  for (const group of groups) {
    for (const item of group.items.filter(({ type }) => type)) {
      const path = `widgets/${item.type}/`;
      if (language === "en") paths.push(path);
      page({
        language,
        path,
        title: `${item.name} – SPDpage`,
        about: `${item.name}: ${item.about}`,
        body: widgetPage(language, group, item),
      });
    }
  }
  const list = `docs/added-widgets/README${suffix(language)}.md`;
  const start = language === "pl" ? "## Jak dodać widget" : "## How to add a widget";
  const guide = read(list).slice(read(list).indexOf(start)).split(/^---$/m)[0];
  page({
    language,
    path: "guide/",
    title: `${t.guideTitle} – SPDpage`,
    about: t.about,
    body: docPage(language, guide, t.guideTitle, list),
  });
  const rest = `docs/integrations${suffix(language)}.md`;
  const [, name, body] = /^# ([^\n]+)\n([\s\S]*)$/m.exec(read(rest));
  page({
    language,
    path: "integrations/",
    title: `${name} – SPDpage`,
    about: t.about,
    body: docPage(language, body, name, rest),
  });
}
paths.push("guide/", "integrations/");
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .flatMap((path) => [path, `pl/${path}`])
    .map((path) => `<url><loc>${SITE}${path}</loc></url>`)
    .join("\n")}\n</urlset>\n`,
);
if (!existsSync(join(out, "index.html"))) throw new Error("nothing was built");
console.log(
  `SPDpage ${version}: ${paths.length * 2} pages, ${readdirSync(join(out, "img/widgets")).length} pictures of widgets`,
);
