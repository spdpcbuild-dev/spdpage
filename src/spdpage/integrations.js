// Service widgets that Homepage does not have. Each one also needs a chapter in docs/integrations.md and
// docs/integrations.pl.md. Texts are [English, Polish]; the other languages are in languages/*.js.
export const integrations = {
  hbm: {
    help: [
      "In HBM open Settings > Homepage, generate a key and copy it at once: it is shown only then. The key only reads totals. Put the address of HBM here, without /api.",
      "W HBM otwórz Ustawienia > Homepage, wygeneruj klucz i od razu go skopiuj: widać go tylko wtedy. Klucz pozwala tylko odczytać liczby. Tutaj wpisz adres samego HBM, bez /api.",
    ],
  },
  netmap: {
    help: [
      "In NetMap open Profile > API keys, create a key and copy it at once: it is shown only then. A user with the Viewer role is enough.",
      "W NetMapie otwórz Profile > API keys, utwórz klucz i od razu go skopiuj: widać go tylko wtedy. Wystarczy użytkownik z rolą Viewer.",
    ],
  },
  psn: {
    help: [
      "Sign in at playstation.com in a private window, open the link below in the same window and copy the 64 characters after npsso. Then close the window without signing out. The key works for about two months and is as good as a password. Safer: use a separate free account that is only a friend of the players.",
      "W oknie prywatnym zaloguj się na playstation.com, w tym samym oknie otwórz link poniżej i skopiuj 64 znaki po słowie npsso. Potem zamknij okno bez wylogowania. Klucz działa ok. dwa miesiące i jest wart tyle, co hasło. Bezpieczniej użyć osobnego, darmowego konta, które jest tylko w znajomych u graczy.",
    ],
    labels: {
      key: ["Key (npsso)", "Klucz (npsso)"],
      player: ["Player shown. Empty: the owner of the key", "Pokazywany gracz. Puste: właściciel klucza"],
      friends: [
        "Who is playing: names after commas, or all for every friend online",
        "Kto teraz gra: nazwy po przecinku albo all, czyli wszyscy znajomi online",
      ],
      games: ["Recently played games: 0 to 10", "Ile ostatnio granych gier: od 0 do 10"],
    },
  },
  steam: {
    help: [
      "Open the page below, sign in and create a key; as the domain enter any name, for example localhost. Steam gives keys only to accounts that have bought something and use Steam Guard on a phone. The key has no end date. For numbers and games to be seen, set Game details to Public in the privacy settings of the profile.",
      "Otwórz stronę poniżej, zaloguj się i utwórz klucz; jako domenę wpisz cokolwiek, np. localhost. Steam daje klucze tylko kontom, które coś kupiły i mają Steam Guard w telefonie. Klucz nie wygasa. Żeby było widać liczby i gry, w ustawieniach prywatności profilu ustaw Szczegóły gier na Publiczne.",
    ],
    labels: {
      key: ["Key", "Klucz"],
      player: ["Player: SteamID or the address of the profile", "Gracz: SteamID albo adres profilu"],
      friends: [
        "Who is playing: names of friends after commas, or all for every friend online",
        "Kto teraz gra: nazwy znajomych po przecinku albo all, czyli wszyscy online",
      ],
      games: ["Recently played games: 0 to 10", "Ile ostatnio granych gier: od 0 do 10"],
    },
  },
};

export const guideFor = (type, language) =>
  `https://github.com/spdpcbuild-dev/spdpage/blob/latest/docs/integrations${String(language).startsWith("pl") ? ".pl" : ""}.md#${type}`;
