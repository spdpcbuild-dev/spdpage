import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

import { extendedTypes, hasExtended, hasLists } from "./kinds";

it("keeps every implemented catalogue entry registered and preserves bilingual coverage", () => {
  const audit = readFileSync("docs/AUDIT-2027-01-01-widget-coverage.md", "utf8");
  const [en, pl] = audit.split("## Polski");
  const rows = (section) => [...section.matchAll(/\| `([^`]+)` \| ([A-Z]) \|/g)].map(([, type, status]) => [type, status]);
  const english = rows(en);
  const polish = rows(pl);
  expect(english).toHaveLength(177);
  expect(new Set(english.map(([type]) => type)).size).toBe(177);
  expect(polish).toEqual(english);
  for (const [type, status] of english) {
    if (["M", "S", "E", "L"].includes(status)) {
      expect(hasExtended(type) || hasLists(type), type).toBe(true);
    }
  }
  expect(new Set(extendedTypes).size).toBe(extendedTypes.length);
});
