import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import i18next from "i18next";
import { createRoot } from "react-dom/client";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { AppearanceContext } from "spdpage/context";
import { SettingsProvider } from "utils/contexts/settings";

import "spdpage/gaming/tiles.css";
import "spdpage/styles.css";
import "styles/globals.css";
import "styles/manrope.css";
import "styles/theme.css";

const demo = [
  [
    "AdGuard Home",
    "adguard",
    0,
    [
      ["16 925 585", "Queries", "Zapytania"],
      ["193 216", "Blocked", "Zablokowane"],
      ["0", "Filtered", "Przefiltrowane"],
      ["2,995 ms", "Latency", "Opóźnienia"],
    ],
  ],
  [
    "Tailscale",
    "tailscale",
    0,
    [
      ["192.168.10.15", "Address", "Adres"],
      ["18 s temu", "Last seen", "Ostatnio dostępny"],
      ["Nigdy", "Expires", "Wygasa za"],
      ["demo@example.test", "User", "Użytkownik"],
      ["DEMO-HOST", "Host", "Host"],
      ["1.104.2-build-long-version", "Client version", "Wersja klienta"],
      ["linux", "Operating system", "System operacyjny"],
    ],
  ],
  [
    "HomeLab Backup Manager",
    "hbm",
    0,
    [
      ["243", "Passed", "Udane"],
      ["3", "Warnings", "Ostrzeżenia"],
      ["3", "Failed", "Nieudane"],
      ["0", "Alarms", "Alarmy"],
      ["2", "Hosts", "Hosty"],
      ["0", "Queued", "W kolejce"],
      ["6", "Schedules", "Harmonogramy"],
    ],
  ],
  [
    "Dozzle",
    "dozzle",
    1,
    [
      ["63", "Running", "Działa"],
      ["0", "Stopped", "Zatrzymane"],
      ["0", "Updates available", "Dostępne aktualizacje"],
      ["63", "Containers", "Kontenery"],
    ],
  ],
  [
    "Portainer",
    "portainer",
    1,
    [
      ["63", "Running", "Działa"],
      ["0", "Stopped", "Zatrzymane"],
      ["63", "Total", "Razem"],
    ],
  ],
  [
    "MikroTik Switch",
    "mikrotik",
    0,
    [
      ["4w1d4h10m43s", "Uptime", "Czas działania"],
      ["1%", "CPU usage", "Obciążenie procesora"],
      ["50%", "Memory used", "Zużyta pamięć"],
      ["36", "Leases", "Dzierżawy"],
    ],
  ],
  [
    "Netdata",
    "netdata",
    0,
    [
      ["2", "Warnings", "Ostrzeżenia"],
      ["0", "Criticals", "Krytyczny"],
      ["2,66 Mbit/s", "Incoming (RX)", "Pobieranie (RX)"],
      ["2,07 Mbit/s", "Outgoing (TX)", "Wysyłanie (TX)"],
    ],
  ],
  [
    "PeaNUT",
    "peanut",
    0,
    [
      ["238,1 V", "Input voltage", "Napięcie wejściowe"],
      ["238,3 V", "Output voltage", "Napięcie wyjściowe"],
      ["29%", "UPS load", "Obciążenie UPS"],
      ["100%", "Battery charge", "Stan baterii"],
      ["Available", "UPS status", "Status UPS"],
    ],
  ],
  [
    "Speedtest Tracker",
    "speedtest",
    0,
    [
      ["927,65 Mbit/s", "Download", "Pobieranie"],
      ["297,10 Mbit/s", "Upload", "Wysyłanie"],
      ["4,072 ms", "Ping", "Ping"],
    ],
  ],
  [
    "Uptime Kuma",
    "uptimekuma",
    0,
    [
      ["67", "Up", "Działające"],
      ["2", "Down", "Niedziałające"],
      ["0", "Pending", "Oczekujące"],
      ["95%", "Uptime", "Czas działania"],
    ],
  ],
  [
    "Seerr",
    "seerr",
    0,
    [
      ["0", "Pending", "Oczekujące"],
      ["169", "Approved", "Zaakceptowane"],
      ["99", "Available", "Ukończone"],
    ],
  ],
  [
    "qBittorrent",
    "qbittorrent",
    0,
    [
      ["38", "Leech", "Pobierane"],
      ["0", "Completed", "Ukończone"],
      ["0", "Seed", "Udostępnianie"],
      ["0 B/s", "Download", "Pobieranie"],
      ["0 B/s", "Upload", "Wysyłanie"],
    ],
  ],
  [
    "Lidarr",
    "lidarr",
    0,
    [
      ["1821", "Wanted", "Poszukiwane"],
      ["17", "Queued", "W kolejce"],
      ["324", "Artists", "Artyści"],
    ],
  ],
  [
    "Radarr",
    "radarr",
    0,
    [
      ["112", "Wanted", "Poszukiwane"],
      ["16", "Queued", "W kolejce"],
      ["420", "Films", "Filmy"],
    ],
  ],
  [
    "Sonarr",
    "sonarr",
    0,
    [
      ["427", "Wanted", "Poszukiwane"],
      ["5", "Queued", "W kolejce"],
      ["105", "Series", "Seriale"],
    ],
  ],
  [
    "Nextcloud",
    "nextcloud",
    0,
    [
      ["12%", "CPU usage", "Obciążenie CPU"],
      ["58%", "Memory usage", "Użycie pamięci"],
      ["401,5 GiB", "Free space", "Wolna przestrzeń"],
      ["2", "Active users", "Aktywni użytkownicy"],
      ["392", "Files", "Pliki"],
      ["0", "Shared items", "Udostępnione elementy"],
      ["1,1 GiB", "Database size", "Rozmiar bazy"],
      ["35.0.4", "Version", "Wersja Nextcloud"],
    ],
  ],
  [
    "Immich",
    "immich",
    1,
    [
      ["4", "Users", "Użytkownicy"],
      ["88 034", "Photos", "Zdjęcia"],
      ["4013", "Videos", "Filmy"],
      ["122,3 GiB", "Storage", "Pamięć"],
    ],
  ],
  [
    "PhotoPrism",
    "photoprism",
    1,
    [
      ["0", "Albums", "Albumy"],
      ["66 562", "Photos", "Zdjęcia"],
      ["2280", "Videos", "Pliki wideo"],
      ["0", "People", "Ludzie"],
    ],
  ],
  [
    "Jellyfin",
    "jellyfin",
    1,
    [
      ["417", "Movies", "Filmy"],
      ["98", "Series", "Seriale"],
      ["2754", "Episodes", "Odcinki"],
      ["31 593", "Songs", "Piosenki"],
      ["1853", "Albums", "Albumy"],
    ],
  ],
  [
    "Plex",
    "plex",
    1,
    [
      ["0", "Active streams", "Aktywne strumienie"],
      ["1910", "Albums", "Albumy"],
      ["455", "Movies", "Filmy"],
      ["98", "Series", "Seriale"],
    ],
  ],
  [
    "Battle.net",
    "battlenet",
    1,
    [
      ["863", "Paragon", "Paragon"],
      ["-", "Greater rift solo", "Głęboka szczelina solo"],
      ["16 323", "Elite kills", "Zabite elity"],
      ["367 007", "Monsters killed", "Zabite potwory"],
      ["2", "Heroes", "Bohaterowie"],
      ["-", "Season paragon", "Paragon w sezonie"],
      ["1/5", "Completed acts", "Ukończone akty"],
    ],
  ],
  [
    "PlayStation Network",
    "psn",
    1,
    [
      ["203", "Level", "Poziom"],
      ["43%", "Next level", "Do następnego"],
      ["0", "Platinum", "Platyna"],
      ["23", "Gold", "Złoto"],
      ["110", "Silver", "Srebro"],
      ["741", "Bronze", "Brąz"],
      ["874", "Trophies", "Trofea"],
      ["No", "PS Plus", "PS Plus"],
      ["0", "Online friends", "Znajomi online"],
    ],
  ],
  [
    "Steam",
    "steam",
    1,
    [
      ["9", "Level", "Poziom"],
      ["51%", "Next level", "Do następnego"],
      ["33", "Games", "Gry"],
      ["1252 godz.", "Play time", "Czas gry"],
      ["0 min", "Last two weeks", "Ostatnie 2 tyg."],
      ["2", "Online friends", "Znajomi online"],
    ],
  ],
  [
    "World of Tanks",
    "wargaming",
    1,
    [
      ["26 528", "Battles", "Bitwy"],
      ["48,6%", "Wins", "Wygrane"],
      ["877", "Average damage", "Średnie obrażenia"],
      ["5197", "Rating", "Ranking"],
      ["0,7", "Destroyed per battle", "Zniszczeni na bitwę"],
      ["27,6%", "Survived", "Przeżyte"],
    ],
  ],
];
function localizedValue(value, language) {
  if (language === "pl") return { Available: "Dostępny", No: "Brak" }[value] ?? value;
  return (
    { "18 s temu": "18s ago", Nigdy: "Never", "1252 godz.": "1252 h" }[value] ??
    value.replace(/(\d),(?=\d)/g, "$1.").replace(/(\d) (?=\d{3}(?:\D|$))/g, "$1,")
  );
}
async function setup() {
  const { language, mode, width, font } = Object.fromEntries(new URLSearchParams(location.search));
  const common = await fetch(`/locales/${language}/common.json`).then((r) => r.json());
  await i18next
    .use(initReactI18next)
    .init({ lng: language, fallbackLng: "en", defaultNS: "common", resources: { [language]: { common } } });
  document.documentElement.lang = language;
  document.documentElement.className = `spdpage theme-slate scheme-${mode} ${mode} ${font || ""}`;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `/spdpage/themes/${mode === "dark" ? "nebula" : "glass"}/theme.css`;
  document.head.append(link);
  const css = document.createElement("style");
  css.textContent = `html,body{background:rgb(var(--sp-base));height:auto}#root{padding:10px;display:grid;grid-template-columns:repeat(auto-fit,${Number(width)}px);gap:10px;align-items:start}.fixture-card{width:${Number(width)}px}.fixture-card h3{margin:5px 8px}`;
  document.head.append(css);
  createRoot(document.querySelector("#root")).render(
    <I18nextProvider i18n={i18next}>
      <SettingsProvider initialSettings={{}}>
        <AppearanceContext.Provider
          value={{ active: true, appearance: { theme: mode === "dark" ? "nebula" : "glass" } }}
        >
          {demo.map(([name, type, extended, fields]) => (
            <section key={type} className="fixture-card service-card p-1 rounded-md" data-widget={type}>
              <h3>{name}</h3>
              <Container service={{ widget: { type, extended: Boolean(extended) } }}>
                {fields.map(([value, en, pl]) => (
                  <Block
                    key={en}
                    literalLabel
                    label={language === "pl" ? pl : en}
                    value={localizedValue(value, language)}
                  />
                ))}
              </Container>
            </section>
          ))}
        </AppearanceContext.Provider>
      </SettingsProvider>
    </I18nextProvider>,
  );
}
setup();
