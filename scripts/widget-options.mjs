// Builds src/spdpage/widget-options.json from the widget documentation, so the editor can show the right
// fields for every service widget. Run after taking over a new Homepage release: node scripts/widget-options.mjs
import { readdirSync, readFileSync, writeFileSync } from "fs";

import { parseDocument } from "yaml";

const docs = "docs/widgets/services";
const secret = /(key|pass|token|secret)/i;
const result = {};

for (const file of readdirSync(docs).filter((name) => name.endsWith(".md") && name !== "index.md")) {
  const text = readFileSync(`${docs}/${file}`, "utf8");
  const title = text.match(/^title: *["']?(.+?)["']?$/m)?.[1] ?? file;
  const fields = [
    ...new Set(
      [...text.matchAll(/fields[^\n`]*:?\s*`(\[[^`]+\])`/gi)].flatMap((match) => {
        try {
          return JSON.parse(match[1]);
        } catch {
          return [];
        }
      }),
    ),
  ].filter((name) => typeof name === "string");
  for (const block of text.matchAll(/```yaml\n([\s\S]*?)```/g)) {
    const node = parseDocument(block[1]).get?.("widget");
    const type = node?.get?.("type");
    if (typeof type !== "string" || result[type]) continue;
    const options = node.items
      .filter((pair) => !["type", "fields"].includes(String(pair.key)))
      .map((pair) => {
        const example = pair.value?.toJSON?.() ?? null;
        const note = (pair.value?.comment ?? pair.key.comment ?? "").trim();
        return {
          name: String(pair.key),
          kind:
            example !== null && typeof example === "object"
              ? "yaml"
              : typeof example === "object"
                ? "string"
                : typeof example,
          example: example !== null && typeof example !== "object" ? String(example) : undefined,
          optional: /optional|default/i.test(note) || undefined,
          secret: secret.test(String(pair.key)) || undefined,
          note: note || undefined,
        };
      });
    result[type] = { title, page: file.slice(0, -3), options, fields };
  }
}

const sorted = Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync("src/spdpage/widget-options.json", `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`${Object.keys(sorted).length} widgets`);
