[English](reading-details.md) | **Polski**

# Rozszerzone widżety bibliotek książek, muzyki i gier

Dodatkowe widoki są tylko do odczytu. Ustawienia kompaktowe, istniejący URL i dane logowania pozostają niezależne. W edytorze widżetu wybierz Rozszerzony, zapisz URL i uwierzytelnienie, następnie zaznacz dodatkowe pola. Listy mają 1–10 wierszy (domyślnie 5); każde pole można niezależnie włączyć. Pulpit korzysta ze zwykłej responsywnej siatki.

| Widżet | Domyślny widok rozszerzony | Opcjonalne szczegóły |
| --- | --- | --- |
| Audiobookshelf | Liczba bibliotek, pozycji, ścieżek, łączny czas i rozmiar | Osobno włącz nazwy bibliotek lub najdłuższe/największe tytuły. |
| Navidrome | Liczba dostępnych bibliotek muzyki, aktywnych transmisji i stan skanera | Osobno włącz najnowsze albumy; nazwy wykonawców mają dodatkowy przełącznik. |
| Jellystat | Liczba odtworzeń i czas, ostatnie dni | Lista dzienna, bez nazw bibliotek i danych użytkowników. Wykorzystuje istniejące ustawienie dni z limitem 365 dni. |
| Komga | Liczba bibliotek i niedostępnych bibliotek | Osobno włącz nazwy bibliotek, ostatnio dodane serie lub najnowsze książki. |
| RomM | Liczba dostępnych platform, gier i zrzutów, rozmiar i anonimowe zestawienie platform | Nazwy platform i łączny czas gry zalogowanego konta wymagają niezależnego włączenia. |

Nazwy i listy tytułów są domyślnie wyłączone. Surowe ścieżki, identyfikatory, użytkownicy, dane logowania, urządzenia i inne prywatne pola nie są zwracane przez nowe rozszerzenia. Brakujące pomiary są pomijane, niedostępny opcjonalny endpoint ma osobny komunikat. Audiobookshelf odczytuje najwyżej 20 bibliotek podczas odświeżenia; gdy jest ich więcej lub odczyt zawiedzie, łączne wartości są pomijane zamiast sugerować kompletność. Nie wywołuje operacji zapisu, skanowania, odtwarzania ani firmware.

## Źródła API

- [Audiobookshelf – statystyki bibliotek](https://api.audiobookshelf.org/#get-a-library-39-s-stats) — `GET /api/libraries`, `GET /api/libraries/{id}/stats`.
- [Subsonic API](https://www.subsonic.org/pages/api.jsp), [Navidrome – skanowanie](https://github.com/navidrome/navidrome/blob/master/server/subsonic/library_scanning.go), [listy albumów](https://github.com/navidrome/navidrome/blob/master/server/subsonic/album_lists.go) — `getMusicFolders`, `getNowPlaying`, `getScanStatus`, opcjonalne `getAlbumList2?type=newest`.
- [Jellystat – implementacja tras](https://github.com/CyferShepard/Jellystat/blob/main/backend/routes/stats.js), [migracja czasu](https://github.com/CyferShepard/Jellystat/blob/main/backend/migrations/095_fs_watch_stats_over_time_include_duration.js) — `GET /stats/getViewsOverTime`. Czas jest w minutach; starsze odpowiedzi z samą liczbą nie zawierają czasu.
- [Komga – biblioteki](https://github.com/gotson/komga/blob/master/komga/src/main/kotlin/org/gotson/komga/interfaces/api/rest/LibraryController.kt), [serie](https://github.com/gotson/komga/blob/master/komga/src/main/kotlin/org/gotson/komga/interfaces/api/rest/SeriesController.kt), [książki](https://github.com/gotson/komga/blob/master/komga/src/main/kotlin/org/gotson/komga/interfaces/api/rest/BookController.kt) — `GET /api/v1/libraries`, opcjonalne `GET /api/v1/series/new`, `GET /api/v1/books/latest`.
- [Statystyki serwera RomM](https://docs.romm.app/5.5.0/administration/server-stats/), [odpowiedź statystyk](https://github.com/rommapp/romm/blob/master/backend/endpoints/responses/stats.py), [odpowiedź platform](https://github.com/rommapp/romm/blob/master/backend/endpoints/responses/platform.py) — `GET /api/stats`, `GET /api/platforms`. Dostęp do platform wymaga odpowiedniego uprawnienia odczytu.

Wdrożone wersje mogą się różnić. Kontrakty oraz testowe odpowiedzi HTTP są sprawdzone; odbiór wymaga weryfikacji na działających instancjach.
