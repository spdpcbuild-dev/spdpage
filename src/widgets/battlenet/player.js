// What a player looks like in each game of Battle.net and which numbers that game gives. Used by the server, by the
// tile and by the form.
const slug = (realm) => decodeURIComponent(realm).trim().toLowerCase().replace(/['’]/g, "").replace(/\s+/g, "-");

// The way a player is written tells the game: an address of a profile, Name#1234 (Diablo III), Name-Realm (World of
// Warcraft) or 2/1/1234567 (StarCraft II).
export function playerOf(value) {
  try {
    const text = String(value ?? "").trim();
    const starcraft = /(?:^|\/profile\/)([1235])\/([12])\/(\d+)/.exec(text);
    if (starcraft) return { game: "sc2", path: starcraft.slice(1, 4).join("/") };
    const diablo = /^([^#/\s]+)#(\d+)$/.exec(text) ?? /diablo.*\/profile\/([^/]+)-(\d+)/i.exec(text);
    if (diablo) return { game: "d3", path: `${encodeURIComponent(decodeURIComponent(diablo[1]))}-${diablo[2]}` };
    const address = /\/character\/(\w+)\/([^/]+)\/([^/?#]+)/.exec(text);
    const [region, realm, name] = address
      ? address.slice(1, 4)
      : [null, ...(/^([^\s/-]+)\s*[-@]\s*(.+)$/.exec(text)?.slice(1, 3).reverse() ?? [])];
    if (!realm || !name) return null;
    const character = encodeURIComponent(decodeURIComponent(name).toLowerCase());
    return { game: "wow", region, path: `${encodeURIComponent(slug(realm))}/${character}` };
  } catch {
    return null; // a % that is not a part of an address
  }
}

export const FIELDS = {
  wow: ["level", "itemLevel", "achievements", "mythic"],
  d3: ["paragon", "rift", "elites", "monsters", "heroes", "season", "acts"],
  sc2: ["league", "matches", "seasonMatches", "points"],
};

// Numbers of another game and those the player does not have stay empty for ever, so known ones take their place.
export function numbersFor(game, chosen, numbers = {}) {
  const own = FIELDS[game] ?? FIELDS.wow;
  const known = own.filter((name) => numbers[name] !== null && numbers[name] !== undefined);
  const picked = (chosen ?? []).filter((name) => own.includes(name));
  const best = known.length > 0 ? picked.filter((name) => known.includes(name)) : picked;
  return [...new Set([...best, ...known, ...picked, ...own])].slice(0, Math.min(chosen?.length || 4, 4));
}
