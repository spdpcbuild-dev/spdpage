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
  wargaming: {
    help: [
      "Sign in on the page below and press Add application. Enter any name, for example SPDpage, choose the type Mobile (Server works only from fixed addresses), press Add and copy the ID of the application. It is free and has no end date.",
      "Zaloguj się na stronie poniżej i dodaj aplikację (Add application). Wpisz dowolną nazwę, np. SPDpage, wybierz typ Mobile (Server działa tylko ze stałych adresów), naciśnij Add i skopiuj ID aplikacji. Jest za darmo i nie wygasa.",
    ],
    labels: {
      key: ["Application ID", "ID aplikacji"],
      game: ["Game", "Gra"],
      region: ["Region", "Region"],
      player: ["Player: nickname in the game", "Gracz: nick w grze"],
      friends: ["Friends: nicknames after commas", "Znajomi: nicki po przecinku"],
      games: ["Vehicles shown: 0 to 10", "Ile pokazać pojazdów: od 0 do 10"],
    },
  },
  battlenet: {
    help: [
      "Sign in on the page below, create a client (any name; the address can be http://localhost) and copy the Client ID and Client Secret. Blizzard gives data of World of Warcraft, Diablo III and StarCraft II. It gives nothing about Diablo IV or who is online.",
      "Zaloguj się na stronie poniżej, utwórz klienta (dowolna nazwa, jako adres może być http://localhost) i skopiuj Client ID oraz Client Secret. Blizzard udostępnia dane z World of Warcraft, Diablo III i StarCraft II. Nie udostępnia niczego z Diablo IV ani o tym, kto jest online.",
    ],
    labels: {
      clientId: ["Client ID", "Client ID"],
      clientSecret: ["Client Secret", "Client Secret"],
      player: [
        "Player: address of the profile, Name-Realm (World of Warcraft) or Name#1234 (Diablo III)",
        "Gracz: adres profilu, Nazwa-Realm (World of Warcraft) albo Nazwa#1234 (Diablo III)",
      ],
      region: ["Region", "Region"],
      friends: [
        "Others from the same game after commas: Name#1234 (Diablo III) or Name-Realm (World of Warcraft)",
        "Inni z tej samej gry po przecinku: Nazwa#1234 (Diablo III) albo Nazwa-Realm (World of Warcraft)",
      ],
      games: [
        "Length of the list (keys, heroes or matches): 0 to 10",
        "Długość listy (klucze, bohaterowie lub mecze): od 0 do 10",
      ],
    },
  },
  xbox: {
    help: [
      "Sign in with a Microsoft account on the page below and create a key. OpenXBL is an unofficial gateway to Xbox: it is free up to 150 questions an hour, and the tile stays below that. The key gives access to your Xbox account, so keep it like a password.",
      "Zaloguj się kontem Microsoft na stronie poniżej i utwórz klucz. OpenXBL to nieoficjalna bramka do Xboksa: za darmo do 150 zapytań na godzinę, a kafel mieści się w tym limicie. Klucz daje dostęp do Twojego konta Xbox, więc chroń go jak hasło.",
    ],
    labels: {
      key: ["OpenXBL key", "Klucz OpenXBL"],
      player: ["Player: gamertag (empty = the owner of the key)", "Gracz: gamertag (puste = właściciel klucza)"],
      friends: ["Friends: all, or gamertags after commas", "Znajomi: all albo gamertagi po przecinku"],
      games: ["Recently played games: 0 to 10", "Ile ostatnio granych gier: od 0 do 10"],
    },
  },
  retroachievements: {
    help: [
      "Sign in, open the settings and copy the Web API Key. It is free, official and has no end date.",
      "Zaloguj się, otwórz ustawienia i skopiuj Web API Key. Jest darmowy, oficjalny i nie wygasa.",
    ],
    labels: {
      key: ["Web API Key", "Web API Key"],
      player: ["Player: name on RetroAchievements", "Gracz: nazwa w RetroAchievements"],
      friends: [
        "Others: all (those followed by the owner of the key), or names after commas",
        "Inni: all (obserwowani przez właściciela klucza) albo nazwy po przecinku",
      ],
      games: ["Recently played games: 0 to 10", "Ile ostatnio granych gier: od 0 do 10"],
    },
  },
  riot: {
    help: [
      "Sign in on the page below. The development key shown there works for 24 hours, enough for a test. For lasting use press Register Product and choose Personal API Key; Riot accepts it by hand. The tile shows League of Legends.",
      "Zaloguj się na stronie poniżej. Widoczny tam klucz deweloperski działa 24 godziny, akurat na próbę. Na stałe naciśnij Register Product i wybierz Personal API Key; Riot zatwierdza go ręcznie. Kafel pokazuje League of Legends.",
    ],
    labels: {
      key: ["Riot API key", "Klucz API Riot"],
      player: ["Player: Riot ID with its ending, Name#TAG", "Gracz: Riot ID z końcówką, Nazwa#TAG"],
      region: ["Region", "Region"],
      friends: ["Friends: Name#TAG after commas", "Znajomi: Nazwa#TAG po przecinku"],
      games: ["Last matches shown: 0 to 10", "Ile pokazać ostatnich meczów: od 0 do 10"],
    },
  },
  nintendo: {
    help: [
      "Nintendo has no public API, so the tile asks an nxapi server. Add your account on the page below and copy the presence address, or run your own server. The public one belongs to a private person, and what you play goes through it. Your user must share its presence with the friend that the server names.",
      "Nintendo nie ma publicznego API, więc kafel pyta serwer nxapi. Dodaj konto na stronie poniżej i skopiuj adres obecności albo uruchom własny serwer. Publiczny należy do osoby prywatnej i to przez niego przechodzi informacja, w co grasz. Twój użytkownik musi udostępniać obecność znajomemu wskazanemu przez serwer.",
    ],
    labels: {
      url: ["Presence address", "Adres obecności"],
      friends: ["Others: their presence addresses after commas", "Inni: ich adresy obecności po przecinku"],
    },
  },
  gog: {
    help: [
      "No key is needed. Open the page below and make the profile, games and playtime visible to everyone. GOG has no public API for this, so the tile reads the public page of the profile and may stop working when GOG changes it.",
      "Klucz nie jest potrzebny. Otwórz stronę poniżej i ustaw profil, gry oraz czas gry jako widoczne dla wszystkich. GOG nie ma do tego publicznego API, więc kafel czyta publiczną stronę profilu i może przestać działać, gdy GOG ją zmieni.",
    ],
    labels: {
      player: ["Player: name on GOG or the address of the profile", "Gracz: nazwa w GOG albo adres profilu"],
      friends: [
        "Friends: names after commas (their profiles must be public)",
        "Znajomi: nazwy po przecinku (ich profile muszą być publiczne)",
      ],
      games: ["Recently played games: 0 to 10", "Ile ostatnio granych gier: od 0 do 10"],
    },
  },
  dozzle: {
    help: [
      "Enter the address of Dozzle and choose authentication. If Dozzle requires its own login, both the user name and password are required. Choose no authentication only when Dozzle allows anonymous access. The tile is read-only and reports available updates from Dozzle.",
      "Wpisz adres Dozzle i wybierz sposób uwierzytelniania. Jeśli Dozzle wymaga własnego logowania, login i hasło są obowiązkowe. Wybierz dostęp bez logowania tylko wtedy, gdy Dozzle pozwala na dostęp anonimowy. Kafel wyłącznie odczytuje dane i informuje o dostępnych aktualizacjach.",
    ],
    labels: {
      url: ["Address of Dozzle", "Adres Dozzle"],
      username: ["User name (required)", "Login (wymagany)"],
      password: ["Password (required)", "Hasło (wymagane)"],
      list: ["Lists under the numbers", "Listy pod liczbami"],
    },
    choices: {
      list: {
        all: [
          "All: need a look, updates and the busiest",
          "Wszystkie: wymagające uwagi, aktualizacje i najbardziej zajęte",
        ],
        attention: ["Only those that need a look and updates", "Tylko wymagające uwagi i aktualizacje"],
        none: ["None, only the numbers", "Żadne, same liczby"],
      },
    },
  },
  rustdesk: {
    help: [
      "Works with every self-hosted RustDesk server, also the free one, without an account or a key. Enter the address of the ID server (hbbs) in your network, not localhost, and the numbers of the devices you want to see. Port 21115 must be open for SPDpage. A click on a computer opens RustDesk on the device in front of you.",
      "Działa z każdym własnym serwerem RustDesk, także darmowym, bez konta i klucza. Wpisz adres serwera ID (hbbs) w Twojej sieci, nie localhost, oraz numery urządzeń, które chcesz widzieć. SPDpage musi mieć dostęp do portu 21115. Kliknięcie komputera otwiera RustDesk na urządzeniu, przy którym siedzisz.",
    ],
    labels: {
      url: ["Address of the ID server", "Adres serwera ID"],
      devices: ["Devices: name=number after commas", "Urządzenia: nazwa=numer po przecinku"],
    },
  },
};

export const guideFor = (type, language) =>
  `https://github.com/spdpcbuild-dev/spdpage/blob/latest/docs/added-widgets/${type}${String(language).startsWith("pl") ? ".pl" : ""}.md`;
