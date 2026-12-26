# SPDpage • rejestr prac

Stan na 26 grudnia 2026 · [Start dla Claude’a](HANDOVER.md) · [Ustalenia](ROADMAP.md)

[Harmonogram 1.0.7 i przydziały](PLAN-1.0.7.md) mają pierwszeństwo. Etap 1 na dev do f236d116. Zakres obejmuje package.json, workflow obrazu i testów, wymagania, notatki oraz procedurę lokalnego buildu. Claude może równolegle przygotować stany widgetów i MikroTik Manager. Zmiany wspólnych plików wcześniej uzgodnić.

Poniższe identyfikatory służą koordynacji. Nie są numerami wydań ani zgłoszeniami GitHub. „Plan” wskazuje proponowanego prowadzącego, bez rozpoczęcia implementacji. Priorytet zachowują wcześniej zaplanowane wersje.

| ID | Stan | Prowadzenie | Zakres i kryterium zakończenia |
|---|---|---|---|
| A01 | Wykonano | ChatGPT | [Inwentaryzacja i audyt](AUDIT-1.0.6.md) na 535204a, porównanie z v2.11.0, przegląd CI i dokumentacja ustaleń. |
| A02 | Harmonogram zapisany | Claude i właściciel | Wskazać już ustalone wydania, prace w toku i pliki współdzielone. Zachować ich kolejność. |
| A03 | W toku | ChatGPT | Zweryfikować testy na bieżącym dev. Przed zmianami rozdzielić wyniki dla tagu i gałęzi. Zebrać bazowe pomiary według planu poniżej. |
| A04 | W toku | ChatGPT | Rozszerzyć regresję edycji, importu, dostępu i awarii. Oddzielić testowanie PR od uprawnień do publikacji. |
| A05 | W toku | ChatGPT | [Wydania](RELEASE-PROCESS.md). Najpierw próba promocji bez wpływu na latest. |
| A06 | Plan | ChatGPT | Ocenić granice modułów i miejsca konfliktów z Homepage. Testować najpierw, wydzielać stopniowo. |
| A07 | Plan | ChatGPT | Prototyp statycznego demo na wspólnych komponentach. Sprawdzić edycję, reset, izolację danych, ścieżki pod GitHub Pages i zgodność mobilną. |
| A08 | W toku | ChatGPT • diagnostyka, Claude • kontrolki | Ujednolicić kontrolki, komunikaty i diagnostykę. Potwierdzić obsługę dotyku, klawiatury, wygaśnięcia tokenu i powrotu usługi. |
| A09 | Plan | Wspólnie | Rozwinąć kreator. ChatGPT proponuje odczyt Portainera i deduplikację, Claude widok sugestii i grupowanie. Uzgodnić format danych przed równoległą pracą. |
| A10 | Plan | Wspólnie | Bezpieczny pierwszy start, wybór zapamiętania, 2FA i GitHub OAuth. Przetestować zachowanie obecnych instalacji oraz odzyskiwanie dostępu. |
| A11 | Plan 1.0.7 | Claude | Kolejne integracje zgodnie z obecnym planem. Weryfikować brak duplikacji widgetów Homepage. |
| A12 | Dalszy etap | Wspólnie | Rozbudowa Quick Launch i prototyp swobodnego pulpitu po obecnie planowanych wersjach. Zachować zgodność klasycznego układu. |
| A13 | Dalszy etap | Właściciel z pomocą zespołu | Materiały społecznościowe, galeria na forum i potwierdzanie kolejnych platform. Bez publikowania w imieniu właściciela bez zlecenia. |

## Jak zweryfikować jakość

- **Regresja.** Czysty start, istniejące YAML Homepage z komentarzami i zmiennymi, edycja formularza, przenoszenie, cofanie, błędny YAML, zapis z dwóch kart, brak uprawnień, pełny dysk, restart w trakcie zapisu, odtworzenie ZIP na pustej konfiguracji. Testować w izolacji na fikcyjnych danych. Zweryfikować ochronę sekretów i raport diagnostyczny.
- **Integracje.** Brak internetu, niedostępność jednego hosta, Portainera lub Beszela, nieaktualny token, ograniczony dostęp, pusta odpowiedź i powrót danych. Pozostałe widgety nadal działają. Przy wykrywaniu rozróżniać brak dostępu od braku usług.
- **UI.** Testy przeglądarkowe, porównania wizualne motywów, szerokości telefonu i komputera, języków, klawiatury i kontrastu. Sprawdzić wzrost tekstu i ukrywanie nadmiaru danych. Ocenić pokrycie własnych modułów osobno od kodu odziedziczonego. 85% było sugestią, nie ustalonym progiem wydania.
- **Wydajność.** Porównać pusty pulpit, 61 przykładowych aplikacji na dwóch hostach i wariant 200 kafelków z 10 hostami. Zapisać SHA, obraz, CPU, RAM, środowisko, liczbę kart, interwały i czas próby. Zmierzyć zimny i ciepły start, pamięć i CPU w spoczynku, czas zapisu, opóźnienie UI, liczbę wywołań API na minutę i zachowanie po zamknięciu wykresu. Powtórzyć w tych samych warunkach, raportować medianę i p95 przy odpowiedniej liczbie próbek. Najpierw pomiar, potem decyzja o limitach. Wstępne hipotezy to 200 MB, 1% jednego rdzenia, 2 s do widoku w LAN, 100 ms reakcji UI i 500 ms zapisu. Brak wyniku pomiarów.
- **Architektura.** Wydzielać stopniowo odpowiedzialności edytora, wyglądu, hostów, widgetów, alertów, kopii, logowania, wykrywania i diagnostyki. Rozważyć wersjonowanie własnego schematu przy pierwszej niekompatybilnej zmianie. Sprawdzić walidację, migrację i powrót bez zmiany formatu plików Homepage. TypeScript oceniać tam, gdzie zmniejszy liczbę błędów. Bez obowiązkowego przepisywania aplikacji.

## Macierz dowodów

| Środowisko | Stan i źródło |
|---|---|
| Ubuntu Server, Portainer, Docker Compose | Działanie zgłoszone przez właściciela. Przy kolejnym teście zapisać konkretne wersje i sposób wdrożenia. |
| Chrome na komputerze i Androidzie, przeglądarka Xiaomi | Działanie zgłoszone przez właściciela. |
| Ubuntu runner amd64 i arm64 | Próby startowe CI dla 1.0.6 potwierdzone w audycie. |
| Linux Mint, Edge | Do osobnego potwierdzenia. |
| Firefox | Brak odnotowanego wyniku. |
| Raspberry Pi, Debian, Proxmox LXC, Unraid, TrueNAS, Synology | Testy na właściwych platformach lub potwierdzenia społeczności. |
| Caddy, Traefik, Nginx Proxy Manager | Instrukcje dla konkretnego wariantu proxy dopiero po weryfikacji. |
| macOS, Safari, iOS | Poza planem własnych testów właściciela. |

Rozróżniać potwierdzenie autora, potwierdzenie społeczności i brak weryfikacji. Dla każdej nowej instrukcji zapisać datę, wersje, zakres i wynik. Sukces na jednym systemie nie dowodzi działania na pozostałych.

## Format kolejnego wpisu

ID • status • prowadzący i recenzent • SHA bazowe • gałąź lub PR • zakres plików • wykonane testy i dowody • ograniczenia • następny krok.

## A08 • baza f236d116

ChatGPT przygotowuje widok diagnostyki w appearance-panel, chronione API, wspólny model stanu oraz odczyt stanu w component.jsx PSN i Portainera. Testy obejmują awarię, ważność klucza, odzyskanie połączenia i prywatność raportu. Claude przejmuje kontrolki po integracji tych plików. Równolegle może pracować nad MikroTik Manager.
