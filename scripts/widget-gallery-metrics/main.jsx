import React from "react";
import { createRoot } from "react-dom/client";
import i18next from "i18next";
import { initReactI18next, I18nextProvider } from "react-i18next";
import { SWRConfig, useSWRConfig } from "swr";
import { AppearanceContext } from "spdpage/context";
import { SettingsProvider } from "utils/contexts/settings";
import { MetricHistoryProvider } from "spdpage/extended/metric-context";
import MetricHistory from "spdpage/extended/metric-view";
import KnowledgeDetails from "spdpage/extended/knowledge-view";
import FritzBox from "widgets/fritzbox/component";
import Syncthing from "widgets/syncthing/component";
import ArgoCD from "widgets/argocd/component";
import Watchtower from "widgets/watchtower/component";
import Zabbix from "widgets/zabbix/component";
import DownloadStation from "widgets/downloadstation/component";
import SABnzbd from "widgets/sabnzbd/component";
import BookOrbit from "widgets/bookorbit/component";
import Homebox from "widgets/homebox/component";
import Mealie from "widgets/mealie/component";
import Paperless from "widgets/paperlessngx/component";
import Plantit from "widgets/plantit/component";
import Changedetection from "widgets/changedetectionio/component";
import FreshRSS from "widgets/freshrss/component";
import Miniflux from "widgets/miniflux/component";
import Tandoor from "widgets/tandoor/component";
import DiskStation from "widgets/diskstation/component";
import Qnap from "widgets/qnap/component";
import Gatus from "widgets/gatus/component";
import Healthchecks from "widgets/healthchecks/component";
import Arcane from "widgets/arcane/component";
import FileBrowser from "widgets/filebrowser/component";
import Omada from "widgets/omada/component";
import Evcc from "widgets/evcc/component";
import Prometheus from "widgets/prometheus/component";
import Proxmox from "widgets/proxmox/component";
import PfSense from "widgets/pfsense/component";
import OpnSense from "widgets/opnsense/component";
import Unraid from "widgets/unraid/component";
import StRelay from "widgets/strelaysrv/component";
import MySpeed from "widgets/myspeed/component";
import OpenMediaVault from "widgets/openmediavault/component";
import DownloadFixture0 from "widgets/nzbget/component";
import DownloadFixture1 from "widgets/pyload/component";
import DownloadFixture2 from "widgets/transmission/component";
import DownloadFixture3 from "widgets/deluge/component";
import DownloadFixture4 from "widgets/flood/component";
import DownloadFixture5 from "widgets/qui/component";
import DownloadFixture6 from "widgets/tdarr/component";
import DownloadFixture7 from "widgets/jdownloader/component";
import DownloadFixture8 from "widgets/rutorrent/component";
import DownloadFixture9 from "widgets/autobrr/component";
import DownloadFixture10 from "widgets/develancacheui/component";
import DownloadFixture11 from "widgets/fileflows/component";
import DownloadFixture12 from "widgets/medusa/component";
import DownloadFixture13 from "widgets/mylar/component";
import DownloadFixture14 from "widgets/readarr/component";
import DownloadFixture15 from "widgets/slskd/component";
import Specialist0 from "widgets/azuredevops/component";
import Specialist1 from "widgets/calibreweb/component";
import Specialist2 from "widgets/channelsdvrserver/component";
import Specialist3 from "widgets/esphome/component";
import Specialist4 from "widgets/gitlab/component";
import Specialist5 from "widgets/mailcow/component";
import Specialist6 from "widgets/octoprint/component";
import Specialist7 from "widgets/booklore/component";
import Specialist8 from "widgets/hdhomerun/component";
import Specialist9 from "widgets/karakeep/component";
import Specialist10 from "widgets/linkwarden/component";
import Specialist11 from "widgets/mastodon/component";
import ActivityFixture0 from "widgets/dispatcharr/component";
import ActivityFixture1 from "widgets/minecraft/component";
import ActivityFixture2 from "widgets/ombi/component";
import ActivityFixture3 from "widgets/sportarr/component";
import ActivityFixture4 from "widgets/suwayomi/component";
import ActivityFixture5 from "widgets/tracearr/component";
import ActivityFixture6 from "widgets/trilium/component";
import ActivityFixture7 from "widgets/unifi_drive/component";
import ActivityFixture8 from "widgets/vikunja/component";
import ActivityFixture9 from "widgets/xteve/component";
import ActivityFixture10 from "widgets/lubelogger/component";
import ActivityFixture11 from "widgets/sparkyfitness/component";
import ActivityFixture12 from "widgets/wallos/component";
import ActivityFixture13 from "widgets/yourspotify/component";
import ActivityFixture14 from "widgets/ghostfolio/component";
import FinalFixture0 from "widgets/atsumeru/component";
import FinalFixture1 from "widgets/docker/component";
import FinalFixture2 from "widgets/gamedig/component";
import FinalFixture3 from "widgets/tubearchivist/component";
import FinalFixture4 from "widgets/unmanic/component";

import config from "../../next-i18next.config.js";

import { readable } from "spdpage/icon-names";
import "styles/globals.css";
import "styles/manrope.css";
import "styles/theme.css";
import "spdpage/styles.css";
import "spdpage/gaming/tiles.css";

const compact = { atsumeru: FinalFixture0, docker: FinalFixture1, gamedig: FinalFixture2, tubearchivist: FinalFixture3, unmanic: FinalFixture4, dispatcharr: ActivityFixture0, minecraft: ActivityFixture1, ombi: ActivityFixture2, sportarr: ActivityFixture3, suwayomi: ActivityFixture4, tracearr: ActivityFixture5, trilium: ActivityFixture6, unifi_drive: ActivityFixture7, vikunja: ActivityFixture8, xteve: ActivityFixture9, lubelogger: ActivityFixture10, sparkyfitness: ActivityFixture11, wallos: ActivityFixture12, yourspotify: ActivityFixture13, ghostfolio: ActivityFixture14, azuredevops: Specialist0, calibreweb: Specialist1, channelsdvrserver: Specialist2, esphome: Specialist3, gitlab: Specialist4, mailcow: Specialist5, octoprint: Specialist6, booklore: Specialist7, hdhomerun: Specialist8, karakeep: Specialist9, linkwarden: Specialist10, mastodon: Specialist11, nzbget: DownloadFixture0, pyload: DownloadFixture1, transmission: DownloadFixture2, deluge: DownloadFixture3, flood: DownloadFixture4, qui: DownloadFixture5, tdarr: DownloadFixture6, jdownloader: DownloadFixture7, rutorrent: DownloadFixture8, autobrr: DownloadFixture9, develancacheui: DownloadFixture10, fileflows: DownloadFixture11, medusa: DownloadFixture12, mylar: DownloadFixture13, readarr: DownloadFixture14, slskd: DownloadFixture15, prometheus: Prometheus, proxmox: Proxmox, pfsense: PfSense, opnsense: OpnSense, unraid: Unraid, strelaysrv: StRelay, myspeed: MySpeed, openmediavault: OpenMediaVault, diskstation: DiskStation, qnap: Qnap, gatus: Gatus, healthchecks: Healthchecks, arcane: Arcane, filebrowser: FileBrowser, omada: Omada, evcc: Evcc, fritzbox: FritzBox, syncthing: Syncthing, argocd: ArgoCD, watchtower: Watchtower, zabbix: Zabbix, downloadstation: DownloadStation, sabnzbd: SABnzbd, bookorbit: BookOrbit, homebox: Homebox, mealie: Mealie, paperlessngx: Paperless, plantit: Plantit, changedetectionio: Changedetection, freshrss: FreshRSS, miniflux: Miniflux, tandoor: Tandoor };
globalThis.React = React;

function Revalidate() {
  const { mutate } = useSWRConfig();
  React.useEffect(() => {
    // Revalidate only hooks which already made a widget request. The browser harness
    // returns the next deterministic API response; this never writes history directly.
    window.advanceGallery = () => mutate((key) => typeof key === "string" && (key.startsWith("/api/services/proxy?") || key.startsWith("/api/docker/statuses?") || key.startsWith("/api/docker/stats?")));
    return () => { delete window.advanceGallery; };
  }, [mutate]);
  return null;
}

async function setup() {
  const { widgets, language, mode, theme, compactOnly } = await fetch("/gallery-fixture").then((response) => response.json());
  const common = await fetch(`/locales/${language}/common.json`).then((response) => response.json());
  await i18next.use(initReactI18next).init({
    lng: language, fallbackLng: "en", defaultNS: "common", resources: { [language]: { common } },
    interpolation: { escapeValue: false }, cacheInBuiltFormats: false,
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
  // Only arrange genuine native widgets in a stable capture surface.
  css.textContent = "html,body{background:rgb(var(--sp-base));height:auto}#services{padding:24px;max-width:1392px;margin:auto}.fixture-group{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}@media(max-width:700px){#services{padding:10px}.fixture-group{grid-template-columns:1fr}}";
  document.head.append(css);

  function Card({ item }) {
    const widget = {
      type: item.type, service_name: item.name, service_group: "Capture", index: 0,
      extended: !compactOnly, url: "http://example.test", ...item.options,
    };
    const Compact = compact[item.type];
    const icon = item.icon ? readable(item.icon, mode) : "";
    return (
      <li className="service" data-name={item.name} data-type={item.type}>
        <div className="service-card p-1 rounded-md font-medium relative overflow-clip">
          <div className="service-title flex select-none z-0">
            <div className="service-icon shrink-0 flex items-center justify-center w-12">
              {item.icon && <span className={icon === "" ? "sp-edged" : undefined}><img src={`/gallery-icon/${icon || item.icon}.webp`} alt="" width="32" height="32" /></span>}
            </div>
            <div className="service-name flex-1 px-2 py-2 text-sm text-left z-10">
              {item.name}
              <p className="service-description text-theme-500 dark:text-theme-300 text-xs font-light">
                {compactOnly ? (language === "pl" ? "Dane testowe" : "Fixture data") : (language === "pl" ? "Dane testowe · obserwacje sesji" : "Fixture data · session observations")}
              </p>
            </div>
          </div>
          <MetricHistoryProvider widget={widget}>
            <Compact service={{ name: item.name, widget }} />
            {!compactOnly && <div className="gaming sp-extended">{item.options.knowledgeDetails && <KnowledgeDetails widget={widget} />}<MetricHistory widget={widget} /></div>}
          </MetricHistoryProvider>
        </div>
      </li>
    );
  }
  createRoot(document.querySelector("#root")).render(
    <I18nextProvider i18n={i18next}>
      <SettingsProvider initialSettings={{}}>
        <AppearanceContext.Provider value={{ active: true, appearance: { theme, icons: "color", hostCharts: "live", hostsEvery: 2 } }}>
          <SWRConfig value={{ fetcher: (url) => fetch(url).then((response) => response.json()), dedupingInterval: 0, shouldRetryOnError: false, revalidateOnFocus: false, revalidateOnReconnect: false }}>
            <Revalidate />
            <main id="services"><ul className="fixture-group">{widgets.map((item) => <Card key={item.type} item={item} />)}</ul></main>
          </SWRConfig>
        </AppearanceContext.Provider>
      </SettingsProvider>
    </I18nextProvider>,
  );
}
setup();
