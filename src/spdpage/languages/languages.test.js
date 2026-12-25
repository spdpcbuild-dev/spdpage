import { readFileSync } from "fs";

import { describe, expect, it, vi } from "vitest";
import { parse } from "yaml";

import { complete, generalFields, headerForms, languageOptions, optionName, say } from "../forms";
import { integrations } from "../integrations";
import { en, pl } from "../text";

import { translations } from "./index";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({}) }));

const formTexts = [
  ...Object.values(headerForms).flatMap(({ title, help, fields }) => [
    title,
    help,
    ...fields.map(({ label }) => label),
  ]),
  ...generalFields.map(({ label }) => label),
  ...Object.values(integrations).flatMap(({ help, labels = {} }) => [help, ...Object.values(labels)]),
]
  .filter(Boolean)
  .map(([english]) => english);

describe("languages", () => {
  it("has every text in Polish", () => expect(Object.keys(pl).sort()).toEqual(Object.keys(en).sort()));

  it.each(Object.entries(translations))("has every text in %s", (id, { text, forms }) => {
    expect(Object.keys(text).sort()).toEqual(Object.keys(en).sort());
    expect(Object.values(text).every(Boolean)).toBe(true);
    expect([...new Set(formTexts)].filter((english) => !forms[english])).toEqual([]);
    for (const option of ["_blank", "_self", "short", "medium", "long", "full", "true", "false", "custom"]) {
      expect(Object.values(forms)).toContain(optionName(option, "", id));
    }
  });

  it("lists the complete languages first and falls back to English", () => {
    const options = languageOptions("partly");
    expect(options.slice(0, complete.length).map(([id]) => id)).toEqual(complete);
    expect(options[1][1]).toBe("Polski");
    expect(options.find(([id]) => id === "nl")[1]).toBe("Nederlands (partly)");
    expect(say(["Date", "Data"], "de")).toBe("Datum");
    expect(say(["Date", "Data"], "pl")).toBe("Data");
    expect(say(["Date", "Data"], "nl")).toBe("Date");
  });

  it("describes every added integration in both guides", () => {
    for (const language of ["", ".pl"]) {
      const list = readFileSync(`docs/added-widgets/README${language}.md`, "utf8");
      for (const type of Object.keys(integrations)) {
        const page = readFileSync(`docs/added-widgets/${type}${language}.md`, "utf8");
        expect(list).toContain(`(${type}${language}.md)`);
        expect(page).toContain(`type: ${type}`);
        for (const [, code] of page.matchAll(/```yaml\n([\s\S]*?)```/g)) expect(() => parse(code)).not.toThrow();
      }
    }
  });
});
