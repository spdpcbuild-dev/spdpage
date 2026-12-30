import { existsSync, readFileSync } from "fs";

import { expect, it } from "vitest";

import options from "./widget-options.json";
import { shownOf, usual } from "./widget-shown";

const shown = (type, values, fields) => shownOf({ type, values, fields }, options[type]);

it("switches on what the tile shows before anything is chosen", () => {
  expect(shown("tailscale")).toEqual(["address", "last_seen", "expires"]);
  expect(shown("adguard")).toEqual(options.adguard.fields);
  expect(shown("portainer")).toEqual(["running", "stopped", "total"]);
  expect(shown("portainer", { kubernetes: "true" })).toEqual(["applications", "services", "namespaces"]);
  expect(shown("beszel", { systemId: "a" })).toEqual(["name", "status", "cpu", "memory"]);
});

it("keeps a choice as it is, also an empty one", () => {
  expect(shown("tailscale", {}, ["os"])).toEqual(["os"]);
  expect(shown("tailscale", {}, [])).toEqual([]);
});

it("knows the same usual numbers as the components", () => {
  const byForm = ["beszel", "komodo", "portainer", "battlenet"];
  Object.entries(options).forEach(([type, { fields }]) => {
    const file = `src/widgets/${type}/component.jsx`;
    if (byForm.includes(type) || !existsSync(file)) return;
    const code = readFileSync(file, "utf8");
    const name = code.match(/withWidgetFields\(\s*\w+,\s*(\w+)/)?.[1];
    if (!name) return;
    const list = code.match(new RegExp(`const ${name} = (\\[[^\\]]*\\]);`))[1];
    expect([...(usual[type] ?? fields)].sort(), type).toEqual(JSON.parse(list.replace(/,\s*\]/, "]")).sort());
  });
});
