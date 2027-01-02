import { readdirSync, readFileSync } from "fs";

import { describe, expect, it, vi } from "vitest";
import { parse } from "yaml";

import { filled, manuals } from "../../../website/manual.mjs";
import { highlights, notesOf, released } from "../../../website/notes.mjs";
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

  it("has the settings, themes and files of the program in the manual; if not, run: node website/manual.mjs", () => {
    for (const [language, path] of Object.entries(manuals)) {
      const source = readFileSync(path, "utf8");
      expect(filled(source, language)).toBe(source);
    }
  });

  it.each([
    ["en", "Gear > Page settings > Global chart settings", "Edit > Bookmark settings", "Edit > Hosts and disks"],
    [
      "pl",
      "Koło zębate > Ustawienia strony > Globalne ustawienia wykresów",
      "Edytuj > Ustawienia Zakładek",
      "Edytuj > Hosty i dyski",
    ],
  ])("documents global chart controls under page settings, not hosts, in %s", (language, charts, bookmarks, hosts) => {
    const source = filled(readFileSync(manuals[language], "utf8"), language);
    const section = (heading) => source.split(`### ${heading}\n\n`)[1]?.split("\n\n### ")[0] ?? "";
    expect(section(charts)).toContain("`hostCharts`");
    expect(section(charts)).toContain("`hostsEvery`");
    expect(section(bookmarks)).toContain("`linksView`");
    expect(section(hosts)).toContain("`diskSpace`");
    expect(section(hosts)).not.toContain("`hostCharts`");
    expect(section(hosts)).not.toContain("`hostsEvery`");
  });

  it("has the manuals and the descriptions of releases in both languages, as the project page needs them", () => {
    const shape = (text) => ({
      headings: [...text.matchAll(/^#+ /gm)].map(([mark]) => mark),
      code: [...text.matchAll(/^```/gm)].length,
    });
    for (const name of ["spdpage", "phone", "integrations"]) {
      const [english, polish] = ["", ".pl"].map((language) => readFileSync(`docs/${name}${language}.md`, "utf8"));
      expect(shape(polish)).toEqual(shape(english));
    }
    expect(released(["1.0.9.md", "1.0.10.md", "1.1.0-dev.md", "0.9.9.md"])).toEqual(["1.0.10", "1.0.9", "0.9.9"]);
    for (const file of readdirSync("docs/releases")) {
      const source = readFileSync(`docs/releases/${file}`, "utf8");
      const [english, polish] = ["en", "pl"].map((language) => notesOf(source, language));
      expect(english).toMatch(/^- /m);
      expect(polish.match(/^- /gm)).toHaveLength(english.match(/^- /gm).length);
      expect(english + polish).not.toContain("docker pull");
    }
    const [first] = highlights("### New\n\n- **One:** does [this](x). And that. [How](y)\n- plain\n");
    expect(first).toBe("**One:** does this.");
  });
});
