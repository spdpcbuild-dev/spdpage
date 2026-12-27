// @vitest-environment jsdom
import { render, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, expect, it, vi } from "vitest";

import { SettingsContext } from "utils/contexts/settings";
import useDashboardLanguage from "utils/hooks/dashboard-language";

import de from "../../../public/locales/de/common.json";
import en from "../../../public/locales/en/common.json";
import es from "../../../public/locales/es/common.json";
import fr from "../../../public/locales/fr/common.json";
import itLocale from "../../../public/locales/it/common.json";
import pl from "../../../public/locales/pl/common.json";
import Component from "./component";

vi.unmock("next-i18next/pages");
vi.mock("utils/proxy/use-widget-api", () => ({
  default: () => ({ data: { passed: 1, warning: 2, failed: 3, alarms: 4, hosts: 5, queued: 6, schedules: 7 } }),
}));

const dictionaries = { en, pl, de, es, fr, it: itLocale };
afterEach(() => vi.unstubAllGlobals());

it("updates every HBM label in the mounted widget when the dashboard language changes", async () => {
  const instance = i18next.createInstance();
  await instance.init({
    lng: "en",
    fallbackLng: "en",
    defaultNS: "common",
    resources: { en: { common: en }, pl: { common: {} } },
    interpolation: { escapeValue: false },
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) => ({ ok: true, json: async () => dictionaries[url.split("/")[2]] })),
  );
  const widgets = [Object.keys(en.hbm).slice(0, 4), Object.keys(en.hbm).slice(4)].map((fields) => ({
    type: "hbm",
    fields,
  }));
  function Dashboard({ language }) {
    useDashboardLanguage(language);
    return (
      <>
        {widgets.map((widget, index) => (
          <Component key={index} service={{ widget }} />
        ))}
      </>
    );
  }
  const screen = (language) => (
    <I18nextProvider i18n={instance}>
      <SettingsContext.Provider value={{ settings: {} }}>
        <Dashboard language={language} />
      </SettingsContext.Provider>
    </I18nextProvider>
  );
  const { container, rerender } = render(screen("en"));
  const labels = () => [...container.querySelectorAll(".service-block-label")].map((item) => item.textContent);
  const first = container.querySelector(".service-block");
  for (const language of ["pl", "de", "es", "fr", "it", "en", "pl"]) {
    rerender(screen(language));
    await waitFor(() => expect(labels()).toEqual(Object.values(dictionaries[language].hbm)));
    expect(container.querySelector(".service-block")).toBe(first);
  }
});
