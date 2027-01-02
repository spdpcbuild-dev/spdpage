import React from "react";
import { createRoot } from "react-dom/client";
import i18next from "i18next";
import { initReactI18next, I18nextProvider } from "react-i18next";
import { SWRConfig, useSWRConfig } from "swr";
import { AppearanceContext } from "spdpage/context";
import { SettingsProvider } from "utils/contexts/settings";
import { BasicContext } from "spdpage/extended/full";
import { hasExtended, hasLists, hasSpecializedExtended } from "spdpage/extended/kinds";
import { MetricHistoryProvider } from "spdpage/extended/metric-context";
import MetricHistory from "spdpage/extended/metric-view";
import Extended from "spdpage/extended";
import { readable } from "spdpage/icon-names";
import { applications, glyphs } from "spdpage/glyphs";

import config from "../../next-i18next.config.js";
import "styles/globals.css";
import "styles/manrope.css";
import "styles/theme.css";
import "spdpage/styles.css";
import "spdpage/gaming/tiles.css";

globalThis.React = React;

function Revalidate() {
  const { mutate } = useSWRConfig();
  React.useEffect(() => {
    window.advanceGallery = () => mutate((key) => typeof key === "string" && key.startsWith("/api/services/proxy?"));
    return () => { delete window.advanceGallery; };
  }, [mutate]);
  return null;
}

async function setup() {
  const { widgets, language, mode, theme, view } = await fetch("/gallery-fixture").then((response) => response.json());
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
  css.textContent = "html,body{background:rgb(var(--sp-base));height:auto}#services{padding:24px;max-width:1392px;margin:auto}.fixture-group{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.fixture-group>li{min-width:0}.service-card{position:relative}";
  document.head.append(css);
  const loaders = import.meta.glob("../../src/widgets/*/component.jsx");
  const loaded = await Promise.all(widgets.map(async(item) => ({
    ...item, Component: (await loaders[`../../src/widgets/${item.type}/component.jsx`]()).default
  })));
  const compact = view === "standard";
  window.catalogueCapabilities = Object.fromEntries(widgets.map(w=>[w.type,hasExtended(w.type)||hasLists(w.type)]));
  function Card({ item }) {
    const { Component } = item;
    const widget = {
      type: item.type, service_name: item.name, service_group: "Capture", index: 0,
      url: "http://example.test", ...item.options, ...(item.localizedOptions?.[language] ?? {}), extended: !compact,
    };
    const icon = item.icon ? readable(item.icon, mode) : "";
    const path = glyphs[applications[item.type]] || glyphs.application;
    return (
      <li className="service" data-name={item.name} data-type={item.type}>
        <div className="service-card p-1 rounded-md font-medium relative overflow-clip">
          <div className="service-title flex select-none z-0">
            <div className="service-icon shrink-0 flex items-center justify-center w-12">
              {item.iconAsset ? <img src={"/gallery-asset/"+item.iconAsset} alt="" width="32" height="32" /> : item.sectionIcon ? <span style={{width:32,height:32,background:"currentColor",mask:"url(/spdpage/sections/"+item.sectionIcon+".svg) center/contain no-repeat"}} aria-hidden="true" data-section-icon={item.sectionIcon}/> : item.icon ? <span className={icon === "" ? "sp-edged" : undefined}><img src={`/gallery-icon/${icon || item.icon}.webp`} alt="" width="32" height="32"/></span> :
                <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" fill="currentColor"><path d={path || "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"} /></svg>}
            </div>
            <div className="service-name flex-1 px-2 py-2 text-sm text-left z-10">
              {item.name}
              <p className="service-description text-theme-500 dark:text-theme-300 text-xs font-light">{language === "pl" ? "Dane testowe" : "Fixture data"}</p>
            </div>
          </div>
          <MetricHistoryProvider widget={widget}>
          <BasicContext.Provider value={compact}>
            {item.type === "mjpeg" ? <div className="relative min-h-[68px]"><Component service={{name:item.name,widget}}/></div> : <Component service={{ name: item.name, widget }} />}
          </BasicContext.Provider>
          {!compact && hasSpecializedExtended(item.type) && !hasLists(item.type) && <Extended widget={widget} />}
          {!compact && <div className="gaming sp-extended"><MetricHistory widget={widget}/></div>}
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
            <main id="services"><ul className="fixture-group">{loaded.map((item) => <Card key={item.type} item={item}/>)}</ul></main>
          </SWRConfig>
        </AppearanceContext.Provider>
      </SettingsProvider>
    </I18nextProvider>
  );
}
setup();
