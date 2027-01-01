import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

import { metricFields } from "./metric-history";

const types = [
  "sabnzbd",
  "atsumeru",
  "booklore",
  "bookorbit",
  "calibreweb",
  "channelsdvrserver",
  "ombi",
  "suwayomi",
  "tubearchivist",
  "karakeep",
  "linkwarden",
  "mailcow",
  "trilium",
  "vikunja",
  "hdhomerun",
];

it.each(["en", "pl", "de", "es", "fr", "it"])("has a translated label for every new chart in %s", (language) => {
  const catalogue = JSON.parse(readFileSync(`public/locales/${language}/common.json`, "utf8"));
  for (const type of types) {
    for (const id of Object.keys(metricFields[type])) {
      const [group, field] = id.split(".");
      expect(catalogue[group]?.[field], `${language}: ${id}`).toBeTypeOf("string");
      expect(catalogue[group][field].trim()).not.toBe("");
    }
  }
});
