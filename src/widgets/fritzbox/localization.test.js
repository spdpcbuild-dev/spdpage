import { readFileSync } from "fs";
import { expect, it } from "vitest";

it.each([
  ["en", "Download", "Upload"],
  ["pl", "Pobieranie", "Wysyłanie"],
  ["de", "Download", "Upload"],
  ["es", "Descarga", "Subida"],
  ["fr", "Réception", "Envoi"],
  ["it", "Download", "Upload"],
])("labels network direction rather than connection state in %s", (language, down, up) => {
  const { fritzbox } = JSON.parse(readFileSync(`public/locales/${language}/common.json`, "utf8"));
  expect(fritzbox.down).toBe(down);
  expect(fritzbox.up).toBe(up);
});
