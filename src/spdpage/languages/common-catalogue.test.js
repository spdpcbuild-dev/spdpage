import { readdirSync, readFileSync } from "fs";
import { join } from "path";

import i18next from "i18next";
import { describe, expect, it } from "vitest";

const languages = ["en", "pl", "de", "es", "fr", "it"];
const dictionaries = Object.fromEntries(
  languages.map((language) => [language, JSON.parse(readFileSync(`public/locales/${language}/common.json`, "utf8"))]),
);

function flatten(value, prefix = "") {
  return Object.fromEntries(
    Object.entries(value).flatMap(([name, text]) =>
      typeof text === "object" && text !== null
        ? Object.entries(flatten(text, `${prefix}${name}.`))
        : [[`${prefix}${name}`, text]],
    ),
  );
}
const canonical = flatten(dictionaries.en);
const tokens = (value) => [...value.matchAll(/{{\s*([^},\s]+)/g)].map((match) => match[1]).sort();
function jsxFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return jsxFiles(path);
    return /\.jsx$/.test(path) && !/\.test\.jsx$/.test(path) ? [path] : [];
  });
}
describe("six complete widget and dashboard catalogues", () => {
  it.each(languages)("has every nonempty value and interpolation token in %s", (language) => {
    const dictionary = flatten(dictionaries[language]);
    expect(Object.keys(dictionary).sort()).toEqual(Object.keys(canonical).sort());
    for (const [key, source] of Object.entries(canonical)) {
      expect(typeof dictionary[key], key).toBe("string");
      expect(dictionary[key].trim(), key).not.toBe("");
      expect(tokens(dictionary[key]), key).toEqual(tokens(source));
    }
  });

  it("defines every literal widget label key in the displayed catalogue", () => {
    const missing = new Set();
    for (const path of jsxFiles("src/widgets")) {
      const content = readFileSync(path, "utf8");
      for (const match of content.matchAll(/\blabel\s*=\s*(?:\{\s*)?["']([A-Za-z][A-Za-z0-9_]*\.[\w.]+)["']/g)) {
        const key = match[1];
        if (
          !Object.hasOwn(canonical, key) &&
          !Object.keys(canonical).some((candidate) => candidate.startsWith(`${key}_`))
        )
          missing.add(key);
      }
    }
    expect([...missing]).toEqual([]);
  });

  it("switches real i18next resources for every catalogue key without changing the instance", async () => {
    const instance = i18next.createInstance();
    await instance.init({
      lng: "en",
      fallbackLng: "en",
      defaultNS: "common",
      resources: Object.fromEntries(languages.map((language) => [language, { common: dictionaries[language] }])),
    });
    for (const language of [...languages, "pl", "en"]) {
      await instance.changeLanguage(language);
      const dictionary = flatten(dictionaries[language]);
      // Verify resources through i18next itself, not just JSON key equality.
      for (const key of Object.keys(canonical)) {
        expect(instance.getResource(language, "common", key), key).toEqual(dictionary[key]);
      }
      expect(instance.t("ui.updateAvailable")).toBe(dictionary["ui.updateAvailable"]);
      expect(instance.t("hbm.passed")).toBe(dictionary["hbm.passed"]);
    }
  });
});
