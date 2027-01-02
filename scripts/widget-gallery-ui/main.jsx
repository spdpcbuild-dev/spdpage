import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import i18next from "i18next";
import { initReactI18next, I18nextProvider } from "react-i18next";
import { SWRConfig, useSWRConfig } from "swr";
import { AppearanceContext } from "spdpage/context";
import { SettingsProvider } from "utils/contexts/settings";
import BackupDetails from "spdpage/extended/backup-view";
import NetworkExtra from "spdpage/extended/network-extra-view";
import OpsDetails from "spdpage/extended/ops-view";
import Extended from "spdpage/extended";
import { Library, Requests } from "spdpage/extended/library-view";
import SpeedtestHistory from "spdpage/extended/speedtest-view";
import PeanutDetails from "spdpage/extended/peanut-view";
import { MetricHistoryProvider } from "spdpage/extended/metric-context";
import MetricHistory from "spdpage/extended/metric-view";
import MediaExtra from "spdpage/extended/media-extra-view";
import { BeszelDetails, CheckmkDetails, ScrutinyDetails, NetmapDetails, TrueNasDetails } from "spdpage/extended/server-view";
import Backrest from "widgets/backrest/component";
import Duplicati from "widgets/duplicati/component";
import Grafana from "widgets/grafana/component";
import NPM from "widgets/npm/component";
import Netbird from "widgets/netbird/component";
import PiHole from "widgets/pihole/component";
import Technitium from "widgets/technitium/component";
import Traefik from "widgets/traefik/component";
import HBM from "widgets/hbm/component";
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
import NetdataEditor from "spdpage/extended/netdata-editor";
import NetdataDetails from "spdpage/extended/netdata-view";
import Kuma from "spdpage/extended/kuma-view";
import NetworkDetails from "spdpage/extended/network-view";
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
import NetMap from "widgets/netmap/component";

import config from "../../next-i18next.config.js";

import { readable } from "spdpage/icon-names";
import "styles/globals.css";
import "styles/manrope.css";
import "styles/theme.css";
import "spdpage/styles.css";
import "spdpage/gaming/tiles.css";

const compact = { emby: BatchEight0, mikrotik: BatchEight1, navidrome: BatchEight2, coinmarketcap: BatchEight3, stocks: BatchEight4, apcups: BatchSeven0, dockhand: BatchSeven1, whatsupdocker: BatchSeven2, pulse: BatchSeven3, homebridge: BatchSeven4, gotify: BatchSeven5, glances: BatchSeven6, frigate: BatchSeven7, moonraker: BatchSeven8, pterodactyl: BatchSeven9, headscale: BatchSix0, tailscale: BatchSix1, gluetun: BatchSix2, cloudflared: BatchSix3, nextdns: BatchSix4, authentik: BatchSix5, netalertx: BatchSix6, pangolin: BatchSix7, wgeasy: BatchSix8, unifi: BatchSix9, kopia: BatchSix10, urbackup: BatchSix11, proxmoxbackupserver: BatchSix12, caddy: Caddy, plex: Plex, jellyfin: Jellyfin, immich: Immich, photoprism: PhotoPrism, nextcloud: Nextcloud, homeassistant: HomeAssistant, netmap: NetMap,  netdata: Netdata, uptimekuma: UptimeKuma, adguard: AdGuard, portainer: Portainer, beszel: Beszel, scrutiny: Scrutiny, checkmk: Checkmk, gitea: Gitea,  backrest: Backrest, duplicati: Duplicati, grafana: Grafana, npm: NPM, netbird: Netbird, pihole: PiHole, technitium: Technitium, traefik: Traefik, truenas: TrueNAS, komga: Komga, romm: RomM, uptimerobot: UptimeRobot, komodo: Komodo, crowdsec: CrowdSec, opendtu: OpenDTU, spoolman: Spoolman, hbm: HBM, qbittorrent: Qbit, sonarr: Sonarr, radarr: Radarr, lidarr: Lidarr, seerr: Seerr, speedtest: Speedtest, peanut: Peanut };
const detail = { emby: Extended, mikrotik: NetworkDetails, navidrome: MediaExtra, apcups: OpsDetails, dockhand: OpsDetails, whatsupdocker: OpsDetails, pulse: OpsDetails, homebridge: OpsDetails, gotify: OpsDetails, glances: OpsDetails, frigate: OpsDetails, moonraker: OpsDetails, pterodactyl: OpsDetails, headscale: NetworkExtra, tailscale: NetworkExtra, gluetun: NetworkExtra, cloudflared: NetworkExtra, nextdns: NetworkExtra, authentik: NetworkExtra, netalertx: NetworkExtra, pangolin: NetworkExtra, wgeasy: NetworkExtra, unifi: NetworkExtra, kopia: BackupDetails, urbackup: BackupDetails, proxmoxbackupserver: BackupDetails, caddy: NetworkDetails, plex: Extended, jellyfin: Extended, immich: Extended, photoprism: Extended, nextcloud: Extended, netmap: NetmapDetails, homeassistant: NetworkDetails,  netdata: NetdataDetails, uptimekuma: Kuma, adguard: NetworkDetails, portainer: Extended, beszel: BeszelDetails, scrutiny: ScrutinyDetails, checkmk: CheckmkDetails, gitea: NetworkDetails,  backrest: BackupDetails, duplicati: BackupDetails, grafana: OpsDetails, npm: NetworkExtra, netbird: NetworkExtra, pihole: NetworkExtra, technitium: NetworkExtra, traefik: NetworkExtra, truenas: TrueNasDetails, komga: MediaExtra, romm: MediaExtra, uptimerobot: OpsDetails, komodo: OpsDetails, crowdsec: NetworkExtra, opendtu: OpsDetails, spoolman: OpsDetails, qbittorrent: Extended, sonarr: Library, radarr: Library, lidarr: Library, seerr: Requests, speedtest: SpeedtestHistory, peanut: PeanutDetails };

globalThis.React = React;

function RevalidateGallery() {
  const { mutate } = useSWRConfig();
  React.useEffect(() => {
    window.advanceGallery = () => mutate((key) => typeof key === "string" && key.startsWith("/api/services/proxy?"));
    return () => { delete window.advanceGallery; };
  }, [mutate]);
  return null;
}
async function setup() {
  const { groups, types, language, mode, theme, settings, peanut_series, compact: compactOnly } = await fetch("/gallery-fixture").then((r) => r.json());
  const common = await fetch(`/locales/${language}/common.json`).then((r) => r.json());
  await i18next.use(initReactI18next).init({
    lng: language, fallbackLng: "en", defaultNS: "common", resources: { [language]: { common } },
    interpolation: { escapeValue: false },
    cacheInBuiltFormats: false,
  });
  config.use[0].init(i18next);
  document.documentElement.lang = language;
  document.documentElement.className = `spdpage theme-slate scheme-${mode} ${mode}`;
  document.documentElement.dataset.spIcons = "color";
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = `/spdpage/themes/${theme}/theme.css`;
  document.head.append(stylesheet);
  const css = document.createElement("style");
  // Only arrange the native cards in a centered, fixed-width capture surface.
  css.textContent = ".sp-panel.sp-gallery-settings{position:static;width:auto;inset:auto;overflow:visible;box-shadow:none;border:0}html,body{background:rgb(var(--sp-base));height:auto}#services{padding:24px;max-width:1392px;margin:auto}.fixture-group{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start;margin-bottom:16px}@media(max-width:700px){#services{padding:10px}.fixture-group{grid-template-columns:1fr}}";
  document.head.append(css);

  function NativeEditor({ widget }) {
    const [values, setValues] = useState(widget);
    return <div className="sp-panel sp-extended sp-gallery-settings"><NetdataEditor identity={widget} values={values} set={(key, value) => setValues((previous) => ({...previous, [key]: value}))} /></div>;
  }

  function Card({ name, widgetData, group }) {
    const widget = { type: widgetData.type, service_name: name, service_group: group, index: 0,
      extended: !compactOnly, url: "http://example.test", ...widgetData.options };
    const Compact = compact[widget.type];
    const Detail = detail[widget.type];
    const icon = readable(widgetData.icon, mode);
    return <li className="service" data-name={name}>
      <div className="service-card p-1 rounded-md font-medium relative overflow-clip">
        <div className="service-title flex select-none z-0">
          <div className="service-icon shrink-0 flex items-center justify-center w-12">
            {widgetData.icon && <span className={icon === "" ? "sp-edged" : undefined}><img src={`/gallery-icon/${icon || widgetData.icon}.webp`} alt="" width="32" height="32" /></span>}
          </div>
          <div className="service-name flex-1 px-2 py-2 text-sm text-left z-10">{name}
            <p className="service-description text-theme-500 dark:text-theme-300 text-xs font-light">{language === "pl" ? "Dane testowe" : "Fixture data"}</p>
          </div>
        </div>
        {compactOnly ? <Compact service={{ name, widget }} /> : settings === "netdata" && widget.type === "netdata" ? <NativeEditor widget={widget} /> : widget.type === "hbm" ? <MetricHistoryProvider widget={widget}>
          <Compact service={{ name, widget }} />
          <div className="gaming sp-extended"><MetricHistory widget={widget} /></div>
        </MetricHistoryProvider> : <>
          <Compact service={{ name, widget }} />
          {Detail && (["qbittorrent", "portainer", "plex", "jellyfin", "emby", "immich", "photoprism", "nextcloud"].includes(widget.type) ? <Detail widget={widget} /> : <div className="gaming sp-extended"><Detail widget={widget} /></div>)}
        </>}
      </div>
    </li>;
  }
  createRoot(document.querySelector("#root")).render(
    <I18nextProvider i18n={i18next}>
      <SettingsProvider initialSettings={{}}>
        <AppearanceContext.Provider value={{ active: true, appearance: { theme, icons: "color", hostCharts: peanut_series ? "live" : "day", hostsEvery: peanut_series ? 2 : 0 } }}>
          <SWRConfig value={{ fetcher: (url) => fetch(url).then((r) => r.json()), dedupingInterval: peanut_series ? 0 : 1000, shouldRetryOnError: false }}>
            {peanut_series && <RevalidateGallery />}
            <main id="services">{Object.entries(groups).map(([group, names]) =>
              <ul className="fixture-group" key={group}>{names.map((name) => <Card key={name} name={name} group={group} widgetData={types[name]} />)}</ul>
            )}</main>
          </SWRConfig>
        </AppearanceContext.Provider>
      </SettingsProvider>
    </I18nextProvider>
  );
}

setup();
