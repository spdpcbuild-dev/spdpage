import React from "react";
import { createRoot } from "react-dom/client";
import i18next from "i18next";
import { initReactI18next, I18nextProvider } from "react-i18next";
import { SWRConfig } from "swr";
import { SettingsProvider } from "utils/contexts/settings";
import Backrest from "widgets/backrest/component";
import Duplicati from "widgets/duplicati/component";
import Grafana from "widgets/grafana/component";
import NPM from "widgets/npm/component";
import Netbird from "widgets/netbird/component";
import PiHole from "widgets/pihole/component";
import Technitium from "widgets/technitium/component";
import Traefik from "widgets/traefik/component";
import Qbit from "widgets/qbittorrent/component";
import Sonarr from "widgets/sonarr/component";
import Radarr from "widgets/radarr/component";
import Lidarr from "widgets/lidarr/component";
import Seerr from "widgets/seerr/component";
import Speedtest from "widgets/speedtest/component";
import Peanut from "widgets/peanut/component";
import TrueNAS from "widgets/truenas/component";
import Komga from "widgets/komga/component";
import RomM from "widgets/romm/component";
import UptimeRobot from "widgets/uptimerobot/component";
import Komodo from "widgets/komodo/component";
import CrowdSec from "widgets/crowdsec/component";
import OpenDTU from "widgets/opendtu/component";
import Spoolman from "widgets/spoolman/component";
import Netdata from "widgets/netdata/component";
import UptimeKuma from "widgets/uptimekuma/component";
import AdGuard from "widgets/adguard/component";
import Portainer from "widgets/portainer/component";
import Beszel from "widgets/beszel/component";
import Scrutiny from "widgets/scrutiny/component";
import Checkmk from "widgets/checkmk/component";
import Gitea from "widgets/gitea/component";
import Caddy from "widgets/caddy/component";
import Plex from "widgets/plex/component";
import Jellyfin from "widgets/jellyfin/component";
import Immich from "widgets/immich/component";
import PhotoPrism from "widgets/photoprism/component";
import Nextcloud from "widgets/nextcloud/component";
import HomeAssistant from "widgets/homeassistant/component";
import BatchSix0 from "widgets/headscale/component";
import BatchSix1 from "widgets/tailscale/component";
import BatchSix2 from "widgets/gluetun/component";
import BatchSix3 from "widgets/cloudflared/component";
import BatchSix4 from "widgets/nextdns/component";
import BatchSix5 from "widgets/authentik/component";
import BatchSix6 from "widgets/netalertx/component";
import BatchSix7 from "widgets/pangolin/component";
import BatchSix8 from "widgets/wgeasy/component";
import BatchSix9 from "widgets/unifi/component";
import BatchSix10 from "widgets/kopia/component";
import BatchSix11 from "widgets/urbackup/component";
import BatchSix12 from "widgets/proxmoxbackupserver/component";
import BatchSeven0 from "widgets/apcups/component";
import BatchSeven1 from "widgets/dockhand/component";
import BatchSeven2 from "widgets/whatsupdocker/component";
import BatchSeven3 from "widgets/pulse/component";
import BatchSeven4 from "widgets/homebridge/component";
import BatchSeven5 from "widgets/gotify/component";
import BatchSeven6 from "widgets/glances/component";
import BatchSeven7 from "widgets/frigate/component";
import BatchSeven8 from "widgets/moonraker/component";
import BatchSeven9 from "widgets/pterodactyl/component";
import BatchEight0 from "widgets/emby/component";
import BatchEight1 from "widgets/mikrotik/component";
import BatchEight2 from "widgets/navidrome/component";
import BatchEight3 from "widgets/coinmarketcap/component";
import BatchEight4 from "widgets/stocks/component";

import config from "../../next-i18next.config.js";
import "styles/globals.css";
import "styles/manrope.css";
import "styles/theme.css";

const compact = { emby: BatchEight0, mikrotik: BatchEight1, navidrome: BatchEight2, coinmarketcap: BatchEight3, stocks: BatchEight4, apcups: BatchSeven0, dockhand: BatchSeven1, whatsupdocker: BatchSeven2, pulse: BatchSeven3, homebridge: BatchSeven4, gotify: BatchSeven5, glances: BatchSeven6, frigate: BatchSeven7, moonraker: BatchSeven8, pterodactyl: BatchSeven9, headscale: BatchSix0, tailscale: BatchSix1, gluetun: BatchSix2, cloudflared: BatchSix3, nextdns: BatchSix4, authentik: BatchSix5, netalertx: BatchSix6, pangolin: BatchSix7, wgeasy: BatchSix8, unifi: BatchSix9, kopia: BatchSix10, urbackup: BatchSix11, proxmoxbackupserver: BatchSix12, caddy: Caddy, plex: Plex, jellyfin: Jellyfin, immich: Immich, photoprism: PhotoPrism, nextcloud: Nextcloud, homeassistant: HomeAssistant,  netdata: Netdata, uptimekuma: UptimeKuma, adguard: AdGuard, portainer: Portainer, beszel: Beszel, scrutiny: Scrutiny, checkmk: Checkmk, gitea: Gitea,  backrest: Backrest, duplicati: Duplicati, grafana: Grafana, npm: NPM, netbird: Netbird, pihole: PiHole, technitium: Technitium, traefik: Traefik, truenas: TrueNAS, komga: Komga, romm: RomM, uptimerobot: UptimeRobot, komodo: Komodo, crowdsec: CrowdSec, opendtu: OpenDTU, spoolman: Spoolman, qbittorrent: Qbit, sonarr: Sonarr, radarr: Radarr, lidarr: Lidarr, seerr: Seerr, speedtest: Speedtest, peanut: Peanut };
globalThis.React = React;

async function setup() {
  const { groups, types, language, mode } = await fetch("/gallery-fixture").then((r) => r.json());
  const common = await fetch(`/locales/${language}/common.json`).then((r) => r.json());
  await i18next.use(initReactI18next).init({
    lng: language, fallbackLng: "en", defaultNS: "common", resources: { [language]: { common } },
    interpolation: { escapeValue: false }, cacheInBuiltFormats: false,
  });
  config.use[0].init(i18next);
  document.documentElement.lang = language;
  document.documentElement.className = `theme-slate ${mode}`;
  const css = document.createElement("style");
  css.textContent = "html,body{height:auto}#services{padding:24px;max-width:1392px;margin:auto}.fixture-group{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start;margin-bottom:16px}@media(max-width:700px){#services{padding:10px}.fixture-group{grid-template-columns:1fr}}";
  document.head.append(css);

  function Card({ name, widgetData, group }) {
    const widget = { type: widgetData.type, service_name: name, service_group: group, index: 0,
      url: "http://example.test", ...widgetData.options, ...widgetData.upstreamOptions };
    const Compact = compact[widget.type];
    return <li className="service" data-name={name}>
      <div className="service-card transition-all mb-2 p-1 rounded-md font-medium text-theme-700 dark:text-theme-200 dark:hover:text-theme-300 bg-theme-100/20 hover:bg-theme-300/20 dark:bg-white/5 dark:hover:bg-white/10 relative overflow-clip shadow-md shadow-theme-900/10 dark:shadow-theme-900/20">
        <div className="service-title flex select-none z-0">
          <div className="service-icon shrink-0 flex items-center justify-center w-12">
            {widgetData.icon && <img src={`/gallery-icon/${widgetData.icon}.webp`} alt="" width="32" height="32" />}
          </div>
          <div className="service-name flex-1 px-2 py-2 text-sm text-left z-10">{name}
            <p className="service-description text-theme-500 dark:text-theme-300 text-xs font-light">{language === "pl" ? "Dane testowe" : "Fixture data"}</p>
          </div>
        </div>
        <Compact service={{ name, widget }} />
      </div>
    </li>;
  }
  createRoot(document.querySelector("#root")).render(
    <I18nextProvider i18n={i18next}>
      <SettingsProvider initialSettings={{}}>
        <SWRConfig value={{ fetcher: (url) => fetch(url).then((r) => r.json()), dedupingInterval: 1000, shouldRetryOnError: false }}>
          <main id="services">{Object.entries(groups).map(([group, names]) =>
            <ul className="fixture-group" key={group}>{names.map((name) => <Card key={name} name={name} group={group} widgetData={types[name]} />)}</ul>
          )}</main>
        </SWRConfig>
      </SettingsProvider>
    </I18nextProvider>
  );
}
setup();
