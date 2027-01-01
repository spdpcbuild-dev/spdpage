[English](README.md) | **Polski**

# Galeria natywnych widgetów z historią obserwacji

Gałąź przygotowawcza wykorzystuje kod SPDpage z commitu `3663f2e7869b218739e08d6e3df230e995167803` i niezmienione kompaktowe komponenty Homepage v2.11.0 z commitu `97a69822f95b7ca62e8f1b1e6f551875b92433c0`. Nie jest to publiczne wydanie ani aktualizacja obrazu Docker.

Osiem widgetów: FRITZ!Box, Syncthing, Argo CD, Watchtower, Zabbix, Download Station, SABnzbd i BookOrbit. Ich istniejące kontrakty odpowiedzi API wykorzystują deterministyczne dane testowe; bez rzeczywistych urządzeń użytkownika, aktywności, nazw plików, danych dostępowych i zapytań do usług na żywo. Wybrane pola kompaktowe BookOrbit są zbiorczymi danymi biblioteki, bez osobistych stanów czytania.

## Odtworzenie

W dokładnej wersji repozytorium SPDpage z zainstalowanymi zależnościami zgodnie z blokadą wersji zainstaluj pakiety Python Playwright i Pillow oraz zgodny Chromium. Ustaw `CHROMIUM` na ścieżkę pliku wykonywalnego lub pozostaw zmienną pustą, aby użyć Chromium zainstalowanego przez Playwright.

```bash
python scripts/widget-gallery-metrics/capture.py --out docs/gallery-prep/2027-01-02-metrics/spdpage --port 3986
python scripts/widget-gallery-metrics/capture.py --compact --out docs/gallery-prep/2027-01-02-metrics/spdpage-compact --port 3988
```

Dla kompaktowego porównania sklonuj Homepage v2.11.0, zainstaluj zgodne zależności według blokady wersji i skopiuj jedynie `scripts/widget-gallery-metrics/` do katalogu `scripts/` tej kopii. Uruchom w tym repozytorium:

```bash
python scripts/widget-gallery-metrics/capture.py --upstream --icon-root /sciezka/do/spdpage/public/spdpage/icons --out /sciezka/do/spdpage/docs/gallery-prep/2027-01-02-metrics/homepage --port 3987
```

Obie procedury przechwytują natywne komponenty widgetów i istniejące style motywów po angielsku oraz po polsku, w trybie jasnym i ciemnym. Do procedury należą jedynie rozmieszczenie kafli i oznaczenie danych testowych. Przeglądarka testowa ponawia istniejące zapytania SWR SPDpage po 0, 30 i 60 sekundach; mock API zwraca kolejną odpowiedź o odpowiednich typach. Produkcyjny mechanizm obserwacji zapisuje rzeczywiste zmiany z tych odpowiedzi; nie wstawia się ani nie rysuje ręcznie historii. Test sprawdza dokładnie trzy zaobserwowane punkty każdego włączonego wykresu. Homepage używa ostatniej odpowiadającej odpowiedzi testowej i przechwytuje rzeczywisty kompaktowy widget, bez imitowania widoku rozszerzonego.

Manifest zrzutów zapisuje dokładny SHA źródła, tekst interfejsu, rozmiary, zapytania, błędy i liczbę punktów wykresów. Dane testowe prezentują ścieżkę renderowania aplikacji; nie są obserwacjami usług na żywo ani wdrożonej instancji.

## Zweryfikowany wynik

96 zrzutów WebP z przeglądarki: 32 rozszerzone SPDpage, 32 kompaktowe SPDpage i 32 kompaktowe Homepage. Wszystkie trzy manifesty nie zawierają nieznanych ścieżek API ani błędów przeglądarki; wszystkie spodziewane odpowiedzi testowe zostały pobrane. Widoki rozszerzone pokazują 22 niezależnie wybrane wykresy na kombinację języka i motywu, z trzema obserwacjami każdy (264 punkty łącznie). Widoki kompaktowe nie mają wykresów. Pięć plików testów mechanizmu przeszło pomyślnie (51 testów). Podczas kontroli wizualnej odnotowano odziedziczony błąd polskiego tłumaczenia FRITZ!Box: etykiety transferu „Down”/„Up” pojawiają się w obu aplikacjach jako „Nie działa”/„Działa”. Są to zrzuty natywne, a nie poprawione makiety; zmiany tłumaczenia produkcyjnego nie są częścią tej gałęzi galerii.

Użyj `sha256sum -c SHA256SUMS` w tym katalogu, by zweryfikować 96 obrazów i trzy manifesty. Galeria wykorzystuje natywne komponenty uruchomione w przeglądarce, a nie wdrożoną usługę.
