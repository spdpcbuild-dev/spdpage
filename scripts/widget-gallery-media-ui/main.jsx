import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import i18next from "i18next";
import { initReactI18next, I18nextProvider } from "react-i18next";
import { SWRConfig } from "swr";
import { AppearanceContext } from "spdpage/context";
import { SettingsProvider } from "utils/contexts/settings";
import MediaExtra from "spdpage/extended/media-extra-view";
import W0 from "widgets/audiobookshelf/component";
import W1 from "widgets/jellystat/component";
import W2 from "widgets/kavita/component";
import W3 from "widgets/bazarr/component";
import W4 from "widgets/prowlarr/component";
import W5 from "widgets/jackett/component";
import W6 from "widgets/maintainerr/component";
import W7 from "widgets/tautulli/component";

import config from "../../next-i18next.config.js";

import { readable } from "spdpage/icon-names";
import "styles/globals.css";
import "styles/manrope.css";
import "styles/theme.css";
import "spdpage/styles.css";
import "spdpage/gaming/tiles.css";

const compact = {audiobookshelf: W0, jellystat: W1, kavita: W2, bazarr: W3, prowlarr: W4, jackett: W5, maintainerr: W6, tautulli: W7};
globalThis.React = React;

async function setup() {
  const { groups, types, language, mode, theme, compactOnly } = await fetch("/gallery-fixture").then((r) => r.json());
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

  function Card({ name, widgetData, group }) {
    const widget = { type: widgetData.type, service_name: name, service_group: group, index: 0,
      extended: !compactOnly, url: "http://example.test", ...widgetData.options };
    const Compact = compact[widget.type];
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
        <Compact service={{ name, widget }} />
        {!compactOnly && <div className="gaming sp-extended"><MediaExtra widget={widget} /></div>}
      </div>
    </li>;
  }
  createRoot(document.querySelector("#root")).render(
    <I18nextProvider i18n={i18next}>
      <SettingsProvider initialSettings={{}}>
        <AppearanceContext.Provider value={{ active: true, appearance: { theme, icons: "color" } }}>
          <SWRConfig value={{ fetcher: (url) => fetch(url).then((r) => r.json()), dedupingInterval: 1000, shouldRetryOnError: false }}>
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
