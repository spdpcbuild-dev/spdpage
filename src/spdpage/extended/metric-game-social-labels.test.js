import { readFileSync } from "fs";

import { describe, expect, it } from "vitest";

import { metricOptions } from "./metric-history";

describe("game, social and developer metric field labels", () => {
  it.each(["en", "pl", "de", "es", "fr", "it"])("has each existing translated widget label in %s", (language) => {
    const catalogue = JSON.parse(
      readFileSync(new URL(`../../../public/locales/${language}/common.json`, import.meta.url), "utf8"),
    );
    for (const type of ["gamedig", "minecraft", "mastodon", "azuredevops", "gitlab"]) {
      for (const field of metricOptions(type)) {
        const [prefix, key] = field.split(".");
        expect(typeof catalogue[prefix]?.[key]).toBe("string");
        expect(catalogue[prefix][key].trim()).not.toBe("");
      }
    }
  });
});
