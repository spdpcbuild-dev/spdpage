import { readFileSync } from "fs";

import { expect, it } from "vitest";

import { metricOptions } from "./metric-history";

it.each(["en", "pl", "de", "es", "fr", "it"])("has each streaming metric label in %s", (language) => {
  const catalogue = JSON.parse(
    readFileSync(new URL(`../../../public/locales/${language}/common.json`, import.meta.url), "utf8"),
  );
  for (const type of ["dispatcharr", "tracearr", "xteve", "yourspotify"]) {
    for (const field of metricOptions(type)) {
      const [prefix, key] = field.split(".");
      expect(typeof catalogue[prefix]?.[key]).toBe("string");
      expect(catalogue[prefix][key].trim()).not.toBe("");
    }
  }
});
