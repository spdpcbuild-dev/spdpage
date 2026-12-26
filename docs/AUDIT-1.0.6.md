# SPDpage 1.0.6 • inwentaryzacja i audyt techniczny

26 grudnia 2026 • Zapis pomiaru z tego dnia. Obowiązujący plan: [PLAN](PLAN.md)

## Materiał i granice badania

Porównano pełne drzewa Git z GitHub API (recursive=1, truncated=false) dla [Homepage v2.11.0](https://github.com/gethomepage/homepage/tree/97a69822f95b7ca62e8f1b1e6f551875b92433c0) i [SPDpage dev](https://github.com/spdpcbuild-dev/spdpage/tree/535204a22c2ec39963e605dd173505f358b5ed9e). Punkt bazowy zgadza się z [HOMEPAGE_VERSION](../HOMEPAGE_VERSION) i [NOTICE](../NOTICE.md). W chwili odczytu dev i latest wskazywały `535204a`, a tag [1.0.6](https://github.com/spdpcbuild-dev/spdpage/tree/1.0.6) wskazywał `26ce9ef`. Niniejsza dokumentacja powstała po pomiarze.

Liczono pliki typu blob według ścieżki i SHA treści. Zmiana nazwy może dać parę usunięcie i dodanie. Zmian samych uprawnień nie liczono. Porównanie całych drzew obejmuje zasoby binarne i dokumentację. Przegląd treści objął wybrane moduły, testy i trzy workflow. To przegląd statyczny uzupełniony o historyczne logi CI. Nie uruchamiano nowego buildu, testów, instancji, pomiarów ani testów bezpieczeństwa.

| Obszar | Dodane | Zmienione | Usunięte | Identyczne |
|---|---:|---:|---:|---:|
| src/spdpage | 118 | 0 | 0 | 0 |
| src/pages/api/spdpage | 21 | 0 | 0 | 0 |
| src/widgets | 75 | 4 | 0 | 834 |
| Pozostałe src | 3 | 25 | 0 | 304 |
| docs | 150 | 1 | 0 | 238 |
| public | 225 | 18 | 0 | 40 |
| website | 11 | 0 | 0 | 0 |
| .github | 3 | 1 | 18 | 0 |
| Pozostałe | 8 | 14 | 2 | 31 |
| **Razem** | **614** | **63** | **20** | **1447** |

Homepage zawierał 1530 plików, SPDpage 2124. W src dodano 217 i zmieniono 29. Żaden plik źródłowy z src nie zniknął. Spośród 20 usuniętych ścieżek 18 należy do .github, pozostałe to AGENTS.md i crowdin.yml. Liczby nie wyrażają wielkości zmian w liniach.

## Mapa modyfikacji po forku

| Obszar | Gdzie czytać | Znaczenie |
|---|---|---|
| Składanie strony | [index.jsx](../src/pages/index.jsx), [kreator](../src/spdpage/components/wizard.jsx), [start](../src/spdpage/server/start.js) | Pierwsze uruchomienie i import już istnieją. Strona korzysta z getServerSideProps, withPageAuth i odczytu konfiguracji na serwerze. |
| Wygląd i układ | [context](../src/spdpage/context.jsx), [sekcje](../src/spdpage/components/sections.jsx), [drag](../src/spdpage/components/drag.js), [sortowanie](../src/spdpage/sort-links.js) | Ponownie wykorzystać motywy, istniejące przeciąganie i reguły kategoryzacji. Swobodne współrzędne wymagają odrębnego modelu. |
| Edycja | [editor-context](../src/spdpage/editor-context.jsx), [config-edit](../src/spdpage/server/config-edit.js), [config-files](../src/spdpage/server/config-files.js), [store](../src/spdpage/server/store.js) | Edytor, modyfikacje YAML, historia i zapis plików. API SPDpage obejmuje 21 plików obsługi tras. |
| Dostęp | [edit-access](../src/spdpage/server/edit-access.js), [auth](../src/utils/auth.js) | Lokalna sesja edycji trwa już 30 dni. Rozszerzenie powinno dać wybór zapamiętania i odwołanie sesji. Zachować istniejące tryby autoryzacji. |
| Hosty | [hosts](../src/spdpage/server/hosts.js), [widok](../src/spdpage/components/hosts.jsx), [live](../src/spdpage/server/live.js), [watch](../src/spdpage/server/watch.js) | Limit 10 hostów. Współdzielony odczyt, cache 3 s, domyślne odświeżanie widoku 5 s. Pętla obserwacji co minutę. Błędy odczytu obsługiwane per host. |
| Kopie konfiguracji | [backup](../src/spdpage/server/backup.js), [auto-backup](../src/spdpage/server/auto-backup.js) | ZIP, podgląd odtworzenia, obsługa sekretów, harmonogram i retencja są zaimplementowane. |
| Strona | [generator](../website/build.mjs), [instrukcja](../website/manual.mjs), [wydania](releases/1.0.6.md) | Zachować generowanie instrukcji i historii z materiałów projektu. |
| Upstream | [upstream.yml](../.github/workflows/upstream.yml) | Codziennie o 06:17 UTC porównuje wydania, sprawdza istniejące zgłoszenia i wskazuje ścieżki zmienione po obu stronach. Nie scala kodu. |

### Integracje

[Rejestr SPDpage](../src/spdpage/integrations.js) i 13 nowych katalogów widgetów są zgodne co do nazw. Są to `battlenet`, `dozzle`, `gog`, `hbm`, `netmap`, `nintendo`, `psn`, `retroachievements`, `riot`, `rustdesk`, `steam`, `wargaming`, `xbox`. [Rozszerzone widoki](../src/spdpage/extended/index.jsx) obejmują Plex, Jellyfin, Emby, Immich, qBittorrent i Portainer. Liczby te dotyczą modułów kodu. Katalog strony uwzględnia też inne rodzaje elementów.

[Portainer](../src/spdpage/extended/readers.js) już odczytuje środowiska, stosy i kontenery z użyciem X-API-Key. Ogranicza listę do 10 środowisk, buforuje wynik na 20 s i może używać wcześniejszego podsumowania po nieudanym odczycie. Dla kreatora potrzebna jest osobna lista propozycji z informacją o kompletności odczytu. Brak danych nie oznacza usunięcia kontenera.

[Dozzle](../src/widgets/dozzle/client.js) korzysta z /api/token i /api/events/stream w obsługiwanych scenariuszach. Zwraca podsumowanie i skrócone listy. Przed rozszerzeniem sprawdzić wersje i tryby uwierzytelnienia. Nie zakładać, że istniejący wynik obejmuje wszystkie aplikacje albo że wystarczy token taki sam jak w Portainerze. Nie wymagać MCP do działania obecnego widgetu.

## Testy i wydania

- [Vitest](../vitest.config.mjs) wyszukuje pliki test i spec w src. W drzewie jest 623 plików testowych, w tym 49 dodanych, 6 zmienionych i 568 identycznych. Wśród nowych jest 26 testowych plików w src/widgets. Nie jest to procent pokrycia kodu.
- [Log zadania image dla 1.0.6](https://github.com/spdpcbuild-dev/spdpage/actions/runs/51876494690/job/160385603801) potwierdza lint i **2298 zaliczonych testów w 623 plikach**. [Przebieg wydania](https://github.com/spdpcbuild-dev/spdpage/actions/runs/51876494690) potwierdza próby uruchomienia na ubuntu-24.04 oraz ubuntu-24.04-arm i sukces release. Sprawdzano stronę, usługi, ikonę i hosty. Nie stanowi to testu na fizycznym Raspberry Pi.
- Na [nowszym commicie 535204a](https://github.com/spdpcbuild-dev/spdpage/actions/runs/51880742388) wykonało się tylko zadanie version, pozostałe pominięto. Zmieniły się także test języków i generator instrukcji. [Publikacja strony](https://github.com/spdpcbuild-dev/spdpage/actions/runs/51880742420) zakończyła się powodzeniem. Wyniku 2298 nie przypisywać nowszemu commitowi.
- [editing.test.js](../src/spdpage/server/editing.test.js) pokrywa m.in. zachowanie komentarzy i sekretów, odrzucanie nieaktualnych zmian, cofanie oraz odtworzenie do pustego katalogu. Zachować te scenariusze.

## Wnioski według priorytetu

1. **Publikacja obrazu.** W [docker-image.yml](../.github/workflows/docker-image.yml) krok push poprzedza oba zadania try. Przy publikacji tagów stabilnych nieudany start może zostać wykryty po udostępnieniu obrazu. Przetestować tymczasowy digest, dopiero potem promować. To obserwacja kolejności operacji, nie informacja o wystąpieniu awarii.
2. **Informacja zwrotna na dev.** Obecne workflow nie uruchamiają pełnych testów przy każdym zwykłym pushu na dev ani PR do dev. Rozdzielić testy od publikacji. [Proces wydań](PLAN.md#6-publikacja-obrazów) opisuje proponowane kryteria.
3. **Pierwszy start.** [README](../README.pl.md) opisuje możliwość ustanowienia pierwszego hasła przez osobę mającą dostęp do strony. Zaplanować kontrolowane przejęcie ustawień przez właściciela, bez naruszania istniejących instalacji.
4. **Odporność zapisu.** writeFiles tworzy historię i zapisuje po kolei, writeAtomic działa dla pojedynczego pliku. W tej funkcji nie widać automatycznego wycofania całej operacji. Przetestować błąd zapisu w połowie oraz możliwość cofnięcia. Nie rozszerzać produktu o pełny system backupu.
5. **Powiązania z Homepage.** Najpierw zabezpieczyć zachowanie strony głównej, usług, auth i rejestrów testami. Wyprowadzać własną logikę do src/spdpage przy okazji zmian. Unikać hurtowego przepisywania. Przy kolejnych aktualizacjach przejrzeć również Dockerfile, entrypoint, zależności i lokalizacje.
6. **Wydajność.** Brak pomiarów pozwalających stwierdzić problem. Sprawdzić rzeczywistą liczbę wywołań źródeł przy wielu kartach, nie wnioskować o niej z samego interwału UI. Plan pomiaru w [planie](PLAN.md#8-jakość).

## Pełna lista zmodyfikowanych plików bazowych

- `.dockerignore`
- `.github/FUNDING.yml`
- `.gitignore`
- `CONTRIBUTING.md`
- `Dockerfile`
- `README.md`
- `SECURITY.md`
- `docker-entrypoint.sh`
- `docs/widgets/services/index.md`
- `eslint.config.mjs`
- `mkdocs.yml`
- `next-i18next.config.js`
- `next.config.js`
- `package.json`
- `pnpm-lock.yaml`
- `public/android-chrome-192x192.png`
- `public/android-chrome-512x512.png`
- `public/apple-touch-icon.png`
- `public/favicon-16x16.png`
- `public/favicon-32x32.png`
- `public/homepage.ico`
- `public/locales/de/common.json`
- `public/locales/en/common.json`
- `public/locales/es/common.json`
- `public/locales/fr/common.json`
- `public/locales/it/common.json`
- `public/locales/pl/common.json`
- `public/mstile-144x144.png`
- `public/mstile-150x150.png`
- `public/mstile-310x150.png`
- `public/mstile-310x310.png`
- `public/mstile-70x70.png`
- `public/safari-pinned-tab.svg`
- `src/__tests__/pages/_document.test.jsx`
- `src/__tests__/pages/api/siteMonitor.test.js`
- `src/__tests__/pages/browserconfig.xml.test.js`
- `src/__tests__/pages/index.test.jsx`
- `src/__tests__/pages/site.webmanifest.test.js`
- `src/components/quicklaunch.jsx`
- `src/components/resolvedicon.jsx`
- `src/components/services/item.jsx`
- `src/components/services/site-monitor.jsx`
- `src/components/services/widget.jsx`
- `src/components/version.jsx`
- `src/components/widgets/datetime/datetime.jsx`
- `src/components/widgets/logo/logo.jsx`
- `src/components/widgets/search/search.jsx`
- `src/instrumentation.js`
- `src/pages/_app.jsx`
- `src/pages/_document.jsx`
- `src/pages/api/releases.js`
- `src/pages/api/siteMonitor.js`
- `src/pages/browserconfig.xml.jsx`
- `src/pages/index.jsx`
- `src/pages/site.webmanifest.jsx`
- `src/utils/auth.js`
- `src/utils/config/service-helpers.js`
- `src/utils/relative-date-formatter.test.js`
- `src/widgets/calendar/component.jsx`
- `src/widgets/calendar/monthly.jsx`
- `src/widgets/components.js`
- `src/widgets/widgets.js`
- `vitest.config.mjs`

## Odtworzenie porównania

W lokalnym klonie zawierającym oba commity wykonać poniższe polecenie. Przy liczeniu według blobów pominąć ewentualne zmiany samego trybu pliku. Po kolejnych commitach nie zastępować przypiętych SHA nazwą gałęzi.

```sh
git diff --no-renames --name-status 97a69822f95b7ca62e8f1b1e6f551875b92433c0 535204a22c2ec39963e605dd173505f358b5ed9e
```
