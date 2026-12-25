// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component, { KEY_PAGE } from "./component";

const show = (answer) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "battlenet" } }} />, {
    settings: { hideErrors: false },
  }).container;
};

describe("widgets/battlenet/component", () => {
  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows the numbers of the game it reads", () => {
    const container = show({
      data: {
        game: "sc2",
        player: { name: "Zerg", online: null },
        numbers: { league: "GOLD", matches: 1500, seasonMatches: 20, points: 900 },
        games: [{ name: "Oceanborn", kind: "1v1", result: "Win", last: null }],
        people: null,
      },
    });
    expect(container.querySelectorAll(".service-block")).toHaveLength(4);
    expectBlockValue(container, "battlenet.league", "GOLD");
    expectBlockValue(container, "battlenet.matches", 1500);
    for (const word of ["Zerg", "Oceanborn", "battlenet.win", "battlenet.list_sc2"])
      expect(container.textContent).toContain(word);
  });

  it("shows a character and others beside it", () => {
    const person = { name: "Thrall", online: null, level: 80, kind: "Elemental Shaman" };
    const container = show({
      data: {
        game: "wow",
        player: { ...person, clan: "Horde" },
        numbers: { level: 80, itemLevel: 640, achievements: 12345, mythic: null },
        games: [{ name: "Dungeon", key: 12, last: null }],
        people: { list: [{ ...person, id: "a", name: "Alt" }], unknown: [] },
      },
    });
    expectBlockValue(container, "battlenet.itemLevel", 640);
    for (const word of ["Thrall [Horde]", "Elemental Shaman", "Alt", "+12"])
      expect(container.textContent).toContain(word);
  });

  it("shows the newest hero of Diablo III and the others", () => {
    const hero = { id: 1, name: "Slayer", kind: "demon-hunter", level: 70, last: null, image: null };
    const container = show({
      data: {
        game: "d3",
        player: { name: "Name#1234", online: null },
        numbers: { paragon: 863, rift: null, elites: 16323, monsters: 9, heroes: 2, season: null, acts: "5/5" },
        hero: {
          ...hero,
          page: "https://eu.diablo3.blizzard.com/hero/1",
          stats: [
            ["damage", 148702],
            ["healing", null],
          ],
          skills: [{ name: "Vault", image: null }],
          items: [{ name: "Goggles", color: "green", image: "https://a/b.png" }],
        },
        games: [{ ...hero, id: 2, name: "Morbius", kind: "necromancer", hardcore: true }],
        people: { list: [{ id: "f", name: "Friend#5", paragon: 100, online: null }], unknown: [] },
      },
    });
    for (const word of ["battlenet.demon-hunter", "battlenet.necromancer · battlenet.hardcore", "battlenet.damage"])
      expect(container.textContent).toContain(word);
    for (const word of ["battlenet.list_d3more", "battlenet.people_d3", "battlenet.paragon 100"])
      expect(container.textContent).toContain(word);
    expect(container.textContent).not.toContain("battlenet.healing");
    expect(container.querySelector(".gaming-hero a").href).toBe("https://eu.diablo3.blizzard.com/hero/1");
    expect(container.querySelector("[data-color=green] img").alt).toBe("Goggles");
  });

  it("explains a refused key", () => {
    const container = show({ data: { problem: "key" } });
    expect(container.textContent).toContain("battlenet.problem_key");
    expect(container.querySelector("a").href).toBe(KEY_PAGE);
  });
});
