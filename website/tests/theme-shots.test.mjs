import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { fileURLToPath } from "node:url";

import { featureVariantName, featureVariants } from "../feature-shots.mjs";

const here = fileURLToPath(new URL("../", import.meta.url));
const themes = ["aurora", "nebula", "orbit", "glass", "sahara"];
const features = ["editor", "proposals-107", "settings-organized-107", "bookmark-edit-107", "notifications-107", "section-visibility-107", "hosts-all", "links-window"];
const unescape = (v) => v.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

test("feature names preserve the interface locale and theme", () => {
  assert.equal(featureVariantName("proposals-107-pl", "orbit"), "proposals-107-orbit-pl");
  assert.equal(featureVariantName("editor", "sahara"), "editor-sahara");
  assert.throws(() => featureVariantName("../editor", "orbit"));
  const v = featureVariants("editor-pl", "Polski edytor", themes.map((t) => [t, t]), "../", () => 'width="1440" height="1000"');
  assert.equal(v.glass.src, "../img/shots/editor-glass-pl.webp");
  assert.equal(v.glass.width, 1440);
  assert.match(v.glass.alt, /glass/);
});

test("browser handler changes src/dimensions/alt only for selected theme and ignores invalid data", () => {
  const code = readFileSync(join(here, "page.js"), "utf8").split("// --- feature screenshot variants")[1].split("// --- themes")[0];
  const apply = runInNewContext(code + "\napplyFeatureTheme;");
  const variants = featureVariants("editor-pl", "Polski edytor", themes.map((t) => [t, t]), "../", () => 'width="1440" height="1000"');
  const actual = { src: variants.aurora.src, width: "1440", height: "1000", alt: variants.aurora.alt };
  const writes = [];
  const img = {
    dataset: { themeShots: JSON.stringify(variants) },
    getAttribute: (name) => actual[name],
    setAttribute: (name, value) => { writes.push([name, value]); actual[name] = value; },
  };
  apply("orbit", [img]);
  assert.equal(actual.src, variants.orbit.src);
  assert.equal(actual.alt, variants.orbit.alt);
  assert.deepEqual(writes.map(([name]) => name), ["alt", "src"]);
  apply("orbit", [img]);
  assert.equal(writes.length, 2);
  apply("unknown", [img, { dataset: { themeShots: "invalid" } }]);
  assert.equal(writes.length, 2);
});

test("both built landing pages and comparison use only one lazy image per feature, with complete theme/locale maps", () => {
  const dist = join(here, "dist");
  for (const locale of ["en", "pl"]) {
    const dir = locale === "pl" ? join(dist, "pl") : dist;
    for (const [file, count] of [[join(dir, "index.html"), 8], [join(dir, "homepage", "index.html"), 1]]) {
      const html = readFileSync(file, "utf8");
      const tags = [...html.matchAll(/<img\b[^>]*\bdata-theme-shots="([^"]*)"[^>]*>/g)];
      assert.equal(tags.length, count, file);
      for (let i = 0; i < tags.length; i++) {
        const [tag, encoded] = tags[i];
        const map = JSON.parse(unescape(encoded));
        assert.deepEqual(Object.keys(map), themes);
        assert.match(tag, /loading="lazy"/);
        const initial = tag.match(/\bsrc="([^"]+)"/)[1];
        assert.equal(initial, map.aurora.src);
        const name = count === 1 ? "editor" : features[i];
        for (const theme of themes) {
          const expected = `${name}-${theme}${locale === "pl" ? "-pl" : ""}.webp`;
          assert.ok(map[theme].src.endsWith("/" + expected), map[theme].src);
          assert.ok(Number.isInteger(map[theme].width) && map[theme].width > 0);
          assert.ok(Number.isInteger(map[theme].height) && map[theme].height > 0);
          assert.ok(existsSync(join(dist, "img", "shots", expected)), expected);
        }
      }
    }
  }
});
