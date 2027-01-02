[English](widget-catalogue-maintenance.md) | **Polski**

# Utrzymanie katalogu widgetów i witryny produktu

Wyszukiwarka produktu korzysta bezpośrednio z dwujęzycznej tabeli dokumentacji [widget-catalogue.md](widget-catalogue.md) / [widget-catalogue.pl.md](widget-catalogue.pl.md). Nie ma ręcznie utrzymywanej drugiej listy na witrynie. Każdy wiersz ma trwały identyfikator widgetu i kategorii. Strona odczytuje z tabel nazwy, opisy, kategorie oraz kolejność; manifest obrazów dostarcza zweryfikowane warianty językowe i motywy. Nie edytujemy wygenerowanego HTML.

Witryna ma dwa niezależne miejsca: Widgety (wizualny katalog i wyszukiwarka) oraz Zalecane aplikacje (`/pl/recommended-stack/`, generowane wyłącznie z recommended-stack.pl.md). Nie powielamy katalogu widgetów na podstronie zalecanych aplikacji. W GUI wybór kategorii i wyszukiwanie filtrują listę bez zmiany zapisanej konfiguracji.

## Publikacja wybranej gałęzi

- Domyślne źródło: **latest**. Push zmieniający dokumentację, witrynę lub odpowiednie ustawienia aplikacji na wybranej gałęzi automatycznie uruchamia Project page i publikuje GitHub Pages z dokładnie tego commitu.
- Aby zmienić źródło/podgląd, ustaw zmienną repozytorium Actions **SPDPAGE_SITE_BRANCH** na latest, dev, beta lub rc, a następnie uruchom Project page na tej samej gałęzi. Pozostałe gałęzie nie publikują. Dla stabilnej witryny przywróć latest.
- Numer pakietu, dokumentacja, katalog, zrzuty, odsyłacze do konfiguracji oraz tag instalacyjny pochodzą z jednego checkoutu. Nie mieszamy list ani grafik DEV/Latest. Zabezpieczenie publikacji sprawdza aktualny commit gałęzi; jeśli jest nowszy, czekamy na jego build. Domyślna gałąź stabilnej witryny pozostaje latest.
- Gałąź musi zawierać pasujący katalog wraz ze zrzutami i metadanymi. Build odrzuca brak pary EN/PL, błędne sumy kontrolne, brak/duplikat widgetu, niezgodną kategorię, nieaktualną wersję lub brak wiersza w tabeli; nie podstawia zrzutów innej gałęzi.

## Aktualizacja katalogu

Zmiany opisów wykonujemy bezpośrednio w odpowiedniej tabeli Markdown. Wyszukiwarka uwzględni je przy najbliższej przebudowie strony. Nie zmieniamy trwałych komentarzy HTML z identyfikatorami widgetów i kategorii ani nazw plików obrazów. Obowiązują oba języki. Dodanie/usunięcie widgetu lub zmiana kategorii wymaga równoczesnej aktualizacji katalogu edytora, mapy kategorii i zrzutów, a następnie wygenerowania metadanych i pary tabel. Przed zatwierdzeniem regeneracji należy sprawdzić zachowanie ręcznych opisów.

Wizualizacja ma być rzeczywistym natywnym komponentem wersji z checkoutu, z fikcyjnymi danymi, ikoną aplikacji/usługi oraz wariantami EN/PL. Widget ogólny bez własnego logotypu używa istniejącej ikony funkcjonalnej SPDpage. Pochodzenie obrazu zapisuje manifest docs/widget-catalogue-images/manifest.json. Pokazujemy tylko faktycznie dostępne widoki rozszerzone; niewydane warianty prep pozostają poza wybraną gałęzią. Witryna przełącza zrzuty ciemne/jasne wraz z motywem.

## Odtworzenie i weryfikacja

Zainstaluj zależności pnpm z zamrożonym lockfile, Python Playwright, Pillow i Chromium. Harness w website/catalogue-capture przechwytuje wyłącznie testowe odpowiedzi, bez kontaktowania się z rzeczywistymi usługami i bez poświadczeń. Dla bieżącej wersji wyrenderuj widok standardowy wszystkich widgetów oraz widok rozszerzony typów mających go w src/spdpage/extended/kinds.js.

    CHROMIUM=/path/to/chromium python website/catalogue-capture/shards.py --out /tmp/catalogue
    python website/catalogue-capture/manifest.py /tmp/catalogue/standard-* /tmp/catalogue/extended-*
    python website/catalogue-generate.py
    python website/catalogue-generate.py --check

W website/ uruchom npm ci i npm run build ze SPDPAGE_SITE_BRANCH ustawionym na gałąź źródłową (domyślnie latest). Test obu języków EN/PL, desktop/mobile, wyszukiwania globalnego i zawężonego, przełączania języka/motywu grafik oraz stron szczegółów:

    CHROMIUM=/path/to/chromium python website/tests/catalogue-browser.py website/dist --version <wersja-pakietu>

CI Project page wykonuje te kontrole przed publikacją. Jeśli test zawiedzie, poprzednia opublikowana witryna pozostaje nienaruszona.

## Odbiór początkowy DEV (1.0.8-dev)

Dokładna rewizja runtime 7b4ebb226bf7f9443fdf02e2980c3f4987124fd3: 177 standardowych widgetów, 27 z faktycznym widokiem rozszerzonym/listą, 816 rzeczywistych zrzutów (EN/PL, ciemny/jasny). Frigate wymagał dodatkowej odpowiedzi testowej; wadliwe zrzuty odrzucono i wykonano ponownie. Preferowane zrzuty zweryfikowano przez sumy kontrolne i pary językowe. Witryna wygenerowała 372 strony; testy katalogu EN/PL desktop/mobile, istniejące testy grafik funkcji oraz test wyszukiwania z dokumentacji zaliczone. To stan przed włączeniem 139 rozszerzeń 2 stycznia. Nie odpytywano usług produkcyjnych.

## Porównanie z Homepage

Podstrona porównania i karty widgetów korzystają z kompletnych wariantów EN/PL × ciemny/jasny z galerii testowej Homepage 2.11.0. Obrazy są sprawdzane z indeksem zrzutów; niepełna para blokuje budowę, a aplikacje bez natywnego odpowiednika (np. HBM) nie mają fikcyjnego porównania. Tabela liczy rzeczywiste pozycje bieżącego katalogu i dostępne widoki rozszerzone.

## Odbiór zintegrowanego DEV (1.0.8-dev)

2.01.2027: runtime `8068aa46ecb5b1677e2bc4eec141a512e3638793` (rewizja opublikowanego obrazu `a6ae0e0aebd7d14ee7863cfd67513eaab6dbafa5` różni się wyłącznie dwiema pustymi liniami starszego harnessu). 177 widgetów standardowych i 166 rozszerzonych/listowych, po cztery warianty językowo-kolorystyczne: 1372 zweryfikowane natywne pliki WebP. Wszystkie 18 wznawialnych partii bez brakujących odpowiedzi testowych i błędów przeglądarki; manifest sprawdził sumy, ikony, rewizję i dostępne widoki. Porównanie z przypiętym Homepage 2.11.0 ma 153 kompletne pary (612 obrazów upstream), bez fikcyjnych odpowiedników. Lokalna budowa witryny: 376 stron, sześć testów Node PASS, rzeczywisty Chromium EN/PL × 1440/1024/390 PASS. Nie odpytywano usług produkcyjnych. Witryna nadal używa ustawionej gałęzi źródłowej (domyślnie latest).
