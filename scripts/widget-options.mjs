// Builds src/spdpage/widget-options.json from the widget documentation, so the editor can show the right
// fields for every service widget. Run after taking over a new Homepage release: node scripts/widget-options.mjs
import { readdirSync, readFileSync, writeFileSync } from "fs";

import { parseDocument } from "yaml";

const docs = "docs/widgets/services";
const secret = /(key|pass|token|secret)/i;
const result = {};
// Widgets with an extended look; the option belongs to SPDpage, so the documentation does not have it.
const extended =
  "plex jellyfin emby immich photoprism nextcloud qbittorrent portainer sonarr radarr lidarr seerr speedtest peanut netdata uptimekuma netmap checkmk beszel scrutiny backrest duplicati kopia urbackup proxmoxbackupserver gitea caddy adguard mikrotik homeassistant bazarr prowlarr jackett maintainerr tautulli kavita truenas grafana dockhand komodo whatsupdocker uptimerobot pihole technitium traefik npm netbird headscale audiobookshelf navidrome jellystat komga romm paperlessngx changedetectionio miniflux apcups pterodactyl frigate moonraker opendtu spoolman tailscale gluetun cloudflared crowdsec nextdns authentik netalertx pangolin wgeasy unifi pulse homebridge gotify glances coinmarketcap stocks".split(
    " ",
  );

for (const file of readdirSync(docs).filter((name) => name.endsWith(".md") && name !== "index.md")) {
  const text = readFileSync(`${docs}/${file}`, "utf8");
  const title = text.match(/^title: *["']?(.+?)["']?$/m)?.[1] ?? file;
  const fields = [
    ...new Set(
      [...text.matchAll(/fields[^\n`]*:?\s*`(\[[^`]+\])`/gi)].flatMap((match) => {
        try {
          return JSON.parse(match[1]);
        } catch {
          return [];
        }
      }),
    ),
  ].filter((name) => typeof name === "string");
  // Where to find the key: the sentences about it above the first example.
  const help = text
    .replace(/^---[\s\S]*?---/, "")
    .split("```")[0]
    .split(/\n\s*\n/)
    .filter((part) => !/^\s*([|!#*-]|Learn more|Allowed fields)/.test(part))
    .join(" ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_]{1,2}(\S[^`*]*?)[`*_]{1,2}/g, "$1")
    .replace(/\s[-*]\s.*$/gm, "")
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .filter((sentence) =>
      /(api[ -]?key|token|password|username|credential|permission|settings? >|account)/i.test(sentence),
    )
    .join(" ")
    .slice(0, 480)
    .trim();
  const link = `${help} ${text}`
    .match(/https:\/\/(?!api\.|example)[^\s)`"'>]*(?:api|token|key)[^\s)`"'>]*/i)?.[0]
    .replace(/[.,]$/, "");
  for (const block of text.matchAll(/```yaml\n([\s\S]*?)```/g)) {
    const node = parseDocument(block[1]).get?.("widget");
    const type = node?.get?.("type");
    if (typeof type !== "string" || result[type]) continue;
    const options = node.items
      .filter((pair) => !["type", "fields"].includes(String(pair.key)))
      .map((pair) => {
        const example = pair.value?.toJSON?.() ?? null;
        const note = (pair.value?.comment ?? pair.key.comment ?? "").trim();
        return {
          name: String(pair.key),
          kind:
            example !== null && typeof example === "object"
              ? "yaml"
              : typeof example === "object"
                ? "string"
                : typeof example,
          example: example !== null && typeof example !== "object" ? String(example) : undefined,
          optional: /optional|default/i.test(note) || undefined,
          secret: secret.test(String(pair.key)) || undefined,
          note: note || undefined,
        };
      });
    if (extended.includes(type)) options.push({ name: "extended", kind: "boolean", example: "true", optional: true });
    result[type] = { title, page: file.slice(0, -3), options, fields, help: help || undefined, link };
  }
}

const sorted = Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync("src/spdpage/widget-options.json", `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`${Object.keys(sorted).length} widgets`);
