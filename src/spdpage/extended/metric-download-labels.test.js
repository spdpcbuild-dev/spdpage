import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

import { metricFields } from "./metric-history";

const types = [
  "autobrr",
  "develancacheui",
  "downloadstation",
  "fileflows",
  "medusa",
  "mylar",
  "readarr",
  "slskd",
  "sportarr",
  "unmanic",
  "esphome",
  "octoprint",
];

it.each(["en", "pl", "de", "es", "fr", "it"])(
  "reuses existing non-empty translated metric labels in %s",
  (language) => {
    const catalogue = JSON.parse(readFileSync(`public/locales/${language}/common.json`, "utf8"));
    for (const type of types) {
      for (const key of Object.keys(metricFields[type])) {
        const [group, field] = key.split(".");
        expect(catalogue[group]?.[field], `${language}: ${key}`).toBeTypeOf("string");
        expect(catalogue[group][field].trim()).not.toBe("");
      }
    }
  },
);
