// @vitest-environment jsdom
// Every number offered in the form of a widget: alone, all together, taken out of all and put back.
import { cleanup } from "@testing-library/react";
import options from "spdpage/widget-options.json";
import { fieldsOf } from "spdpage/widget-shown";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const answer = vi.hoisted(() => ({ data: undefined }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: () => ({ data: answer.data, error: undefined }) }));

const files = import.meta.glob("./*/component.jsx");
const names = Object.entries(options).filter(([type, { fields }]) => fields.length && files[`./${type}/component.jsx`]);

// Data of any shape: whatever is read from it is there, a list has one item, a number is 1.
function anything() {
  const item = () => anything();
  return new Proxy(function data() {}, {
    get(_, key) {
      if (key === Symbol.toPrimitive) return (hint) => (hint === "string" ? "1" : 1);
      if (key === Symbol.iterator) return () => [item()][Symbol.iterator]();
      if (key === "length") return 1;
      if (
        key === "error" ||
        key === "detail" ||
        key === "message" ||
        key === "problem" ||
        key === "then" ||
        key === "$$typeof"
      )
        return undefined;
      if (key === "toString" || key === "valueOf") return () => "1";
      if (typeof key === "string" && key in Array.prototype) return (...all) => [item()][key](...all);
      if (typeof key === "string" && key in String.prototype) return (...all) => "1"[key](...all);
      if (key === "toFixed") return () => "1";
      return item();
    },
    apply: () => 1,
  });
}

vi.stubGlobal("fetch", () => new Promise(() => {}));
const values = {
  arcane: { env: 0 },
  beszel: { systemId: "1" },
  battlenet: { player: "Name#1234" },
  openmediavault: { method: "services.getStatus" },
  authentik: { version: 2 },
  tracearr: { view: "summary" },
};
afterEach(cleanup);

async function audit(type, known, data) {
  answer.data = data;
  const { default: Component } = await files[`./${type}/component.jsx`]();
  const all = fieldsOf({ type, values: values[type] }, known);
  const labels = (fields) => {
    const { container } = renderWithProviders(<Component service={{ widget: { type, ...values[type], fields } }} />);
    const found = [...container.querySelectorAll(".service-block-label")].map((node) => node.textContent);
    cleanup();
    return found;
  };
  const alone = Object.fromEntries(all.map((name) => [name, labels([name])]));
  return {
    all,
    alone,
    together: labels(all),
    without: (name) => labels(all.filter((other) => other !== name)),
    none: labels([]),
  };
}

// Numbers that depend on what the service answers, so made-up data cannot bring them; the tests of these widgets have them.
const elsewhere = {
  azuredevops: ["status"],
  battlenet: ["paragon", "rift", "elites", "monsters", "heroes", "season", "acts"],
  beszel: ["name", "status", "updated", "cpu", "memory", "disk", "network", "temp", "load", "gpu", "uptime"].concat([
    "services",
    "updates",
    "battery",
    "agent",
  ]),
  homeassistant: ["people_home", "lights_on", "switches_on"],
  octoprint: ["job_completion"],
  stash: ["scenesPlayed", "playCount", "playDuration", "sceneSize", "sceneDuration", "imageSize", "galleries"].concat([
    "performers",
    "studios",
    "movies",
    "tags",
    "oCount",
  ]),
  unifi: ["lan", "lan_devices", "wlan", "wlan_devices"],
  uptimerobot: ["lastDown", "downDuration", "sitesUp", "sitesDown"],
};

describe("numbers of widgets", () => {
  it.each(names)("%s: every switch changes the tile, off and on again", async (type, known) => {
    const missing = [];
    for (const data of [undefined, anything()]) {
      try {
        const { all, alone, together, without, none } = await audit(type, known, data);
        const bad = all.filter(
          (name) =>
            alone[name].length !== 1 || (alone[name].length === 1 && without(name).length !== together.length - 1),
        );
        expect(none).toEqual([]);
        missing.push(bad);
      } catch (error) {
        if (error.name === "AssertionError") throw error;
        // made-up data does not suit every widget
      }
    }
    const never = missing.reduce((all, bad) => all.filter((name) => bad.includes(name)));
    expect(never.filter((name) => !elsewhere[type]?.includes(name))).toEqual([]);
  });
});
