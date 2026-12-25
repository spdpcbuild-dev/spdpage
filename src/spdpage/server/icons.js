// Icons: the bundled pack, and pictures taken from the pages people link to.
import { createHash } from "crypto";
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync } from "fs";
import { Agent } from "https";
import { join } from "path";

import { http, https } from "follow-redirects";

import { gameIcons } from "spdpage/game-icons";
import { DATA_DIR, writeAtomic } from "spdpage/server/store";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");
const PACK = join(process.cwd(), "public", "spdpage", "icons");
export const SITE_ICON_DIR = join(DATA_DIR, "icons");
export const siteIconPattern = /^[a-f0-9]{16}\.(png|jpg|webp|gif|ico|svg)$/;
const MAX_FILES = 600;
const TIMEOUT = 6000;

let index;
function packIndex() {
  if (!index) {
    try {
      index = JSON.parse(readFileSync(join(PACK, "index.json"), "utf8"));
    } catch (error) {
      logger.error("Could not read the icon pack: %s", error.message);
      index = {};
    }
  }
  return index;
}

export function packIcon(name, mask) {
  const entry = Object.hasOwn(packIndex(), name) ? packIndex()[name] : null;
  if (!entry) return null;
  const [start, colour, shape] = entry;
  const data = Buffer.alloc(mask ? shape : colour);
  const file = openSync(join(PACK, "pack.bin"), "r");
  try {
    readSync(file, data, 0, data.length, mask ? start + colour : start);
  } finally {
    closeSync(file);
  }
  return data;
}

// Words that say what a page is for, not which application it is.
const common = new Set(
  (
    "home homepage server login log-in sign-in web webui ui app apps dashboard admin panel index welcome page site " +
    "local localhost lan nas host main start test demo portal manager management online official the and for www com " +
    "net org io dev docs documentation download news blog shop store mail cloud files media system status router " +
    "strona glowna logowanie zaloguj panel serwer"
  ).split(" "),
);

const slug = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replaceAll("ł", "l")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const known = (name) => name.length > 1 && !common.has(name) && Object.hasOwn(packIndex(), name);

// "Jellyfin", "Home Assistant" or "Proxmox VE - node1": the whole text first, then its parts.
export function matchName(value) {
  const parts = [value, ...String(value ?? "").split(/\s[-–—|·:•]\s|[|·•:]/)];
  for (const part of parts) {
    const name = slug(part);
    for (const form of [name, name.replaceAll("-", "")]) if (known(form)) return form;
  }
  return null;
}

export function matchWords(value) {
  const words = slug(value).split("-").filter(Boolean);
  for (let size = Math.min(3, words.length - 1); size > 0; size -= 1) {
    for (let start = 0; start + size <= words.length; start += 1) {
      const group = words.slice(start, start + size);
      for (const form of [group.join("-"), group.join("")]) if (form.length > 2 && known(form)) return form;
    }
  }
  return null;
}

function matchHost(hostname) {
  if (/^[\d.:[\]]+$/.test(hostname)) return null;
  const labels = hostname.replace(/^www\./, "").split(".");
  // "jellyfin.example.com" names the application first, "github.com" just before its ending.
  return [labels[0], labels.at(-2)].filter(Boolean).map(slug).find(known) ?? null;
}

const insecure = new Agent({ rejectUnauthorized: false }); // home servers often have their own certificates

export function download(url, limit) {
  return new Promise((resolve, reject) => {
    const secure = url.startsWith("https:");
    const request = (secure ? https : http).get(
      url,
      {
        agents: { https: insecure },
        maxRedirects: 5,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; SPDpage)", Accept: "text/html,image/*,*/*;q=0.8" },
      },
      (response) => {
        const chunks = [];
        let size = 0;
        const done = () => {
          clearTimeout(timer);
          resolve({ status: response.statusCode, url: response.responseUrl ?? url, body: Buffer.concat(chunks) });
        };
        response.on("data", (chunk) => {
          chunks.push(chunk);
          size += chunk.length;
          if (size > limit) {
            done();
            request.destroy();
          }
        });
        response.on("end", done);
        response.on("error", reject);
      },
    );
    const timer = setTimeout(() => request.destroy(new Error("timeout")), TIMEOUT);
    request.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

// The type is read from the file itself, never from its name or the answer's headers.
export function pictureType(data) {
  if (data.length < 16) return null;
  const start = data.toString("latin1", 0, 12);
  if (start.startsWith("\x89PNG")) return "png";
  if (start.startsWith("\xff\xd8\xff")) return "jpg";
  if (start.startsWith("GIF8")) return "gif";
  if (start.startsWith("RIFF") && start.endsWith("WEBP")) return "webp";
  if (start.startsWith("\x00\x00\x01\x00")) return "ico";
  const text = data.toString("utf8", 0, 2000).trimStart();
  return /^(<\?xml|<!--|<!doctype svg|<svg)/i.test(text) && /<svg[\s>]/i.test(text) ? "svg" : null;
}

const attribute = (tag, name) => {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return (match?.[2] ?? match?.[3] ?? match?.[4] ?? "").replaceAll("&amp;", "&").trim();
};

const largest = (sizes) => Math.max(0, ...(String(sizes ?? "").match(/\d+/g) ?? []).map(Number));

export function readPage(html) {
  const icons = (html.match(/<link\s[^>]*>/gi) ?? []).flatMap((tag) => {
    const rel = attribute(tag, "rel").toLowerCase();
    const href = attribute(tag, "href");
    if (!href || !/(^|\s)(icon|apple-touch-icon(-precomposed)?)(\s|$)/.test(rel)) return [];
    const vector = /\.svg(\?|$)/i.test(href) || attribute(tag, "type").includes("svg");
    const size = largest(attribute(tag, "sizes")) || (rel.includes("apple") ? 180 : 32);
    return [{ href, score: vector ? 400 : Math.min(size, 512) }];
  });
  const meta = (html.match(/<meta\s[^>]*>/gi) ?? [])
    .filter((tag) =>
      ["application-name", "apple-mobile-web-app-title", "og:site_name"].includes(
        (attribute(tag, "name") || attribute(tag, "property")).toLowerCase(),
      ),
    )
    .map((tag) => attribute(tag, "content"));
  const title = html.match(/<title[^>]*>([^<]*)/i)?.[1]?.trim();
  return {
    names: [...meta, title].filter(Boolean),
    icons: icons.sort((a, b) => b.score - a.score).map((icon) => icon.href),
  };
}

export function listSiteIcons() {
  try {
    return readdirSync(SITE_ICON_DIR).filter((name) => siteIconPattern.test(name));
  } catch {
    return [];
  }
}

function keep(data) {
  const type = pictureType(data);
  if (!type) return null;
  const name = `${createHash("sha256").update(data).digest("hex").slice(0, 16)}.${type}`;
  const file = join(SITE_ICON_DIR, name);
  if (!existsSync(file)) {
    if (listSiteIcons().length >= MAX_FILES) return null;
    writeAtomic(file, data);
  }
  return `/api/spdpage/icon/${name}`;
}

async function siteIcon(base, icons, last = ["/favicon.ico"]) {
  for (const href of [...icons.slice(0, 4), ...last]) {
    try {
      const inline = href.match(/^data:[^,]*?(;base64)?,(.*)$/is);
      let data;
      if (inline)
        data = Buffer.from(inline[1] ? inline[2] : decodeURIComponent(inline[2]), inline[1] ? "base64" : "utf8");
      else {
        const url = new URL(href, base).href;
        if (!/^https?:/.test(url)) continue;
        const answer = await download(url, 1024 * 1024);
        if (answer.status === 200 && answer.body.length <= 1024 * 1024) data = answer.body;
      }
      const saved = data && keep(data);
      if (saved) return saved;
    } catch {
      // try the next one
    }
  }
  return null;
}

// Best guess first: the application's own icon, then the picture the page shows, then looser matches.
export async function findIcons({ href, name }) {
  let url = null;
  try {
    url = new URL(href);
    if (!/^https?:$/.test(url.protocol)) url = null;
  } catch {
    // no address yet: the name alone may be enough
  }
  let page = { names: [], icons: [] };
  let site = null;
  if (url) {
    try {
      const answer = await download(url.href, 512 * 1024);
      page = readPage(answer.body.toString("utf8"));
      site = await siteIcon(answer.url, page.icons);
    } catch {
      // switched off, or it refuses the connection
    }
  }
  const pack = (found) => (found ? `${found}.png` : null);
  const found = [
    pack(matchName(name)),
    ...page.names.map((title) => pack(matchName(title))),
    url && pack(matchHost(url.hostname)),
    site,
    pack(matchWords(name)),
    ...page.names.map((title) => pack(matchWords(title))),
  ];
  return [...new Set(found.filter(Boolean))].slice(0, 6);
}

// Known addresses first; when a page has moved its pictures, the page itself tells where they are now.
async function gameIcon({ icon, pictures, page }) {
  if (icon) return icon;
  const saved = await siteIcon(page, pictures, []);
  if (saved) return saved;
  try {
    const answer = await download(page, 1024 * 1024);
    return await siteIcon(answer.url, readPage(answer.body.toString("utf8")).icons);
  } catch {
    return null;
  }
}

const gameMemory = new Map(); // a found picture stays the same until a restart

// The icons to choose from for a widget of a game network, as [{ name, game, icon }].
export async function findGameIcons(type) {
  const known = Object.hasOwn(gameIcons, type) ? gameIcons[type] : [];
  const found = await Promise.all(
    known.map(async (entry) => {
      const kept = gameMemory.get(entry);
      const icon = kept && listSiteIcons().includes(kept.split("/").at(-1)) ? kept : await gameIcon(entry);
      if (icon && entry.page) gameMemory.set(entry, icon);
      return { name: entry.name, game: entry.game ?? null, icon };
    }),
  );
  return found.filter(({ icon }) => icon);
}
