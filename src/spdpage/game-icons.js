// Icons of games for the tiles of game networks: names from the bundled pack, or the pictures of the official pages.
// SPDpage does not carry the pictures of the pages; the server of the person who picks one downloads it.
export const gameIcons = {
  wargaming: [
    {
      name: "World of Tanks",
      game: "wot",
      pictures: [
        "https://eu-wotp.wgcdn.co/static/6.17.0_044857/wotp_static/img/core/frontend/scss/common/img/favicon-192x192.png",
      ],
      page: "https://worldoftanks.eu/en/",
    },
    {
      name: "World of Warships",
      game: "wows",
      pictures: ["https://wows-web-static.wgcdn.co/wowsp/2fe2cb1f/images/apple_180.png"],
      page: "https://worldofwarships.eu/en/",
    },
    {
      name: "World of Tanks Blitz",
      game: "wotb",
      pictures: ["https://wotblitz.com/images/logo-blitzshield.svg"],
      page: "https://wotblitz.com/en",
    },
    { name: "Wargaming.net", pictures: ["https://wargaming.net/favicon.ico"], page: "https://wargaming.com/en/" },
  ],
  battlenet: [
    { name: "Battle.net", pictures: ["https://eu.shop.battle.net/favicon.ico"], page: "https://eu.shop.battle.net/" },
    {
      name: "World of Warcraft",
      pictures: ["https://baseui.akamaized.net/icons/world-of-warcraft.svg"],
      page: "https://worldofwarcraft.blizzard.com/en-gb/",
    },
    {
      name: "Diablo III",
      pictures: ["https://baseui.akamaized.net/icons/diablo-iii.svg"],
      page: "https://eu.diablo3.blizzard.com/en-gb/",
    },
    {
      name: "StarCraft II",
      pictures: ["https://baseui.akamaized.net/icons/starcraft-ii.svg"],
      page: "https://starcraft2.blizzard.com/en-gb/",
    },
  ],
  gog: [
    {
      name: "GOG",
      pictures: ["https://store-static-modular.gog-statics.com/en/assets/favicons/apple-touch-icon-180x180.png"],
      page: "https://www.gog.com/en/",
    },
  ],
  retroachievements: [
    {
      name: "RetroAchievements",
      pictures: ["https://static.retroachievements.org/assets/images/favicon.webp"],
      page: "https://retroachievements.org/",
    },
  ],
  psn: [{ name: "PlayStation", icon: "playstation.png" }],
  steam: [{ name: "Steam", icon: "steam.png" }],
  xbox: [{ name: "Xbox", icon: "xbox.png" }],
  nintendo: [{ name: "Nintendo Switch", icon: "nintendo-switch.png" }],
  riot: [
    { name: "League of Legends", icon: "league-of-legends-icon.png" },
    { name: "Riot Games", icon: "riot.png" },
  ],
};
