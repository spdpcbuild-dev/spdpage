import { describe, expect, it } from "vitest";

import { topics, whatIs } from "./link-topics";
import { arrange, chooseIcons, isSorted, propose, readLinks } from "./sort-links";

const group = (name, index, links) => ({
  name,
  group: true,
  path: [index],
  items: links.map((link, place) => {
    const [title, href] = [link].flat();
    return { name: title, path: [index, place], main: { href: href ?? "http://192.168.1.10" } };
  }),
});
const sorted = (bookmarks, language = "en", change = {}) => {
  const read = readLinks(bookmarks);
  return arrange(read, { ...propose(read), ...change }, language);
};
const names = (groups) => groups.map(({ name, links }) => [name, links.map((link) => link.name)]);

describe("sorting bookmarks", () => {
  it("knows an application by its name, also inside a longer one, and by its address", () => {
    expect(whatIs({ name: "Uptime Kuma (NAS)" }).topic).toBe("monitoring");
    expect(whatIs({ name: "Battle.net" }).topic).toBe("games");
    expect(whatIs({ name: "Disney+" }).topic).toBe("streaming");
    expect(whatIs({ name: "x-kom" }).topic).toBe("shopping");
    expect(whatIs({ name: "Moje filmy", href: "https://radarr.home.lan" }).topic).toBe("movies");
    expect(whatIs({ name: "Repo", href: "https://www.github.com/me" }).topic).toBe("development");
    expect(whatIs({ name: "Something", href: "http://192.168.1.10:8080" })).toBeNull();
    expect(whatIs({ name: "Something", href: "not an address" })).toBeNull();
  });

  it("puts what does the same next to each other, by name, and makes sections that are missing", () => {
    const result = sorted([group("Arr", 0, ["Sonarr", "Lidarr", "Seerr", "Radarr", "SongKong", "My page"])], "pl");
    expect(names(result)).toEqual([
      ["Arr", ["Seerr", "Radarr", "Sonarr", "My page"]],
      ["Muzyka", ["Lidarr", "SongKong"]],
    ]);
    expect(result[1].icon).toBe("mdi-music");
  });

  it("uses a section of one's own that has a fitting name", () => {
    const result = sorted([group("Różne", 0, ["Spotify", "Blog"]), group("Muzyka i radio", 1, ["Navidrome"])], "pl");
    expect(names(result)).toEqual([
      ["Różne", ["Blog"]],
      ["Muzyka i radio", ["Navidrome", "Spotify"]],
    ]);
  });

  it("makes no section for one link and leaves unknown links in their order", () => {
    const result = sorted([group("Mix", 0, ["Zeta", "Plex", "Alfa"])]);
    expect(names(result)).toEqual([["Mix", ["Plex", "Zeta", "Alfa"]]]);
  });

  it("follows a change of one link and sees when there is nothing to do", () => {
    const mix = [group("Mix", 0, ["Blog", "Plex"]), group("Other", 1, [])];
    expect(names(sorted(mix, "en", { 0.1: 1 }))).toEqual([
      ["Mix", ["Blog"]],
      ["Other", ["Plex"]],
    ]);
    expect(isSorted(sorted(mix))).toBe(false);
    expect(isSorted(sorted([group("Mix", 0, ["Plex", "Blog"])]))).toBe(true);
  });

  it("leaves a link that was put somewhere by hand", () => {
    const read = readLinks([group("Mix", 0, ["Plex", "Sonarr", "Spotify"]), group("Music", 1, ["Navidrome"])]);
    expect(propose(read)["0.2"]).toBe(1);
    expect(propose(read, ["Spotify"])["0.2"]).toBe(0);
  });

  it("finds an icon for each section without one, by its name or by its links", () => {
    const result = sorted([
      group("Network", 0, ["My page"]),
      group("Qwerty", 1, ["Plex", "Sonarr"]),
      group("Asdf", 2, ["Something"]),
      group("Mine", 3, ["Else"]),
    ]);
    expect(chooseIcons(result, ({ name }) => (name === "Mine" ? "mine.png" : undefined))).toEqual({
      0: "mdi-lan",
      1: "mdi-movie-open",
      2: "mdi-folder",
    });
  });

  it("has every name of a section in six languages and each application once in its topic", () => {
    for (const { names: titles, apps, icon } of topics) {
      expect(titles).toHaveLength(6);
      expect(icon).toMatch(/^mdi-[a-z-]+$/);
      const list = apps.split(/[\s|]+/).filter(Boolean);
      expect(list.filter((app, index) => list.indexOf(app) !== index)).toEqual([]);
      expect(list.filter((app) => !/^[a-z0-9]+$/.test(app))).toEqual([]);
    }
  });
});
