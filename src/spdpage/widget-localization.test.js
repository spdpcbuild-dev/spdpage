import i18next from "i18next";
import { describe, expect, it } from "vitest";

import de from "../../public/locales/de/common.json";
import en from "../../public/locales/en/common.json";
import es from "../../public/locales/es/common.json";
import fr from "../../public/locales/fr/common.json";
import itLocale from "../../public/locales/it/common.json";
import pl from "../../public/locales/pl/common.json";
import { say } from "./forms";
import { integrations } from "./integrations";
import { widgetChoiceLabel, widgetFieldLabel, widgetHelpText, widgetOptionLabel } from "./widget-localization";
import catalogue from "./widget-localization.json";
import widgetOptions from "./widget-options.json";

const dictionaries = { en, pl, de, es, fr, it: itLocale };
const languages = Object.keys(dictionaries);

describe("inherited widget configuration localization", () => {
  it.each(languages)("localizes every widget configuration control in %s", async (language) => {
    const i18n = i18next.createInstance();
    await i18n.init({
      lng: language,
      defaultNS: "common",
      resources: { [language]: { common: dictionaries[language] } },
    });
    for (const [type, widget] of Object.entries(widgetOptions)) {
      const added = integrations[type];
      if (widget.help) {
        expect(added?.help ? say(added.help, language) : widgetHelpText(type, widget.help, language)).toBeTruthy();
        if (!added?.help) {
          expect(catalogue.helps[type]).toHaveLength(languages.length);
          expect(catalogue.helps[type].every(Boolean)).toBe(true);
        }
      }
      for (const option of widget.options) {
        expect(catalogue.options[option.name]).toHaveLength(languages.length);
        expect(catalogue.options[option.name].every(Boolean)).toBe(true);
        expect(widgetOptionLabel(option.name, language)).toBeTruthy();
        for (const [id, label] of option.choices ?? []) {
          const custom = added?.choices?.[option.name]?.[id];
          if (custom) expect(say(custom, language)).toBeTruthy();
          else {
            expect(catalogue.choices[label]).toHaveLength(languages.length);
            expect(widgetChoiceLabel(label, language)).toBeTruthy();
          }
        }
      }
      for (const field of widget.fields) {
        const label = widgetFieldLabel(i18n.t.bind(i18n), type, field);
        expect(typeof label, `${type}.${field}`).toBe("string");
        expect(label, `${type}.${field}`).toBeTruthy();
        // Property identifiers must not leak as untranslated label keys.
        expect(label, `${type}.${field}`).not.toBe(`${type}.${field}`);
        if (!/^[a-z][a-z]+$/i.test(field) || field.toLowerCase() !== label.toLowerCase())
          expect(label, `${type}.${field}`).not.toBe(field);
      }
    }
  });
  it("only translates labels and does not change unknown user configuration keys", () => {
    expect(widgetOptionLabel("my_private_key", "pl")).toBe("my_private_key");
    expect(widgetOptionLabel("url", "pl")).toBe("Adres (URL)");
    expect(widgetChoiceLabel("Europe", "pl")).toBe("Europa");
    expect(widgetHelpText("adguard", "original", "en")).toBe(widgetOptions.adguard.help);
  });
});
