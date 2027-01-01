[English](media-details.md) | **Polski**

# Rozszerzone widżety multimedialne

SPDpage rozszerza sześć dotychczasowych widżetów Homepage bez zastępowania widoków kompaktowych i zapisanych danych logowania. W edytorze włącz **Rozszerzony**, wybierz poszczególne szczegóły i liczbę wierszy (1–10, domyślnie 5). Zapisany wybór zastępuje wartości domyślne; każdy przełącznik można wyłączyć. Dane logowania pozostają po stronie serwera.

| Widżet | Szczegóły | API aplikacji tylko do odczytu |
| --- | --- | --- |
| Bazarr | Odcinki z brakującymi napisami (serial, numer i tytuł odcinka, języki napisów) oraz filmy z brakującymi napisami; ostatnia historia napisów (język, dostawca, ocena i czas). | [Brakujące odcinki](https://github.com/morpheus65535/bazarr/blob/master/bazarr/api/episodes/wanted.py), [brakujące filmy](https://github.com/morpheus65535/bazarr/blob/master/bazarr/api/movies/wanted.py) |
| Prowlarr | Liczba zapytań i pobrań według indeksatora, niepowodzenia, zapytania RSS/uwierzytelnianie i czasy odpowiedzi. Ostrzeżenie dotyczy zgłoszonych niepowodzeń, nie aktywnego testu połączenia. | [Zasób statystyk](https://github.com/Prowlarr/Prowlarr/blob/develop/src/Prowlarr.Api.V1/Indexers/IndexerStatsResource.cs), [model statystyk](https://github.com/Prowlarr/Prowlarr/blob/develop/src/NzbDrone.Core/IndexerStats/IndexerStatistics.cs) |
| Jackett | Skonfigurowane indeksatory, informacja o ostatnim zgłoszonym błędzie, typ i język indeksatora. Bez treści błędów, linków, testów i ustawień. | [Kontroler indeksatorów](https://github.com/Jackett/Jackett/blob/master/src/Jackett.Server/Controllers/IndexerApiController.cs), [model indeksatora](https://github.com/Jackett/Jackett/blob/master/src/Jackett.Common/Models/DTO/Indexer.cs) |
| Maintainerr | Obsłużone pozycje według typu, odzyskane bajty, miejsce do odzyskania, pojemność i wolne miejsce (jeżeli dokładne), liczby i największe kolekcje. | [Kontroler statystyk](https://github.com/maintainerr/maintainerr/blob/main/apps/server/src/modules/storage-metrics/storage-metrics.controller.ts), [kontrakt odpowiedzi](https://github.com/maintainerr/maintainerr/blob/main/packages/contracts/src/storage-metrics/index.ts) |
| Tautulli | Aktywne transmisje, odtwarzanie i transmisja bezpośrednia, transkodowanie, przepustowość, postęp i ostatnia historia odtwarzania. Bez nazw użytkowników, adresów IP, identyfikatorów klientów i danych sesji. | [Oficjalna dokumentacja API](https://docs.tautulli.com/api-reference) (`get_activity`, `get_history`) |
| Kavita | Serie, pliki, rozdziały, tomy, gatunki, tagi, osoby i rozmiar biblioteki, jeśli dostępne. | [Kontroler statystyk](https://github.com/Kareadita/Kavita/blob/develop/Kavita.Server/Controllers/StatsController.cs), [ServerStatisticsDto](https://github.com/Kareadita/Kavita/blob/develop/Kavita.Models/DTOs/Statistics/ServerStatisticsDto.cs) |

Przykład (istniejący klucz pozostaje bez zmian):

```yaml
widget:
  type: bazarr
  url: http://bazarr.local
  key: "{{HOMEPAGE_VAR_BAZARR_KEY}}"
  extended: true
  showCount: 6
  mediaDetails: bazarr.missingEpisodes,bazarr.missingMovies,ext_mediaSubtitleLanguages
```

Brak `mediaDetails` włącza domyślnie wszystkie dostępne sekcje i parametry. Specjalna wartość `none` ukrywa wszystkie pola rozszerzenia. Edytor zarządza poprawnymi identyfikatorami dla każdego widżetu; `mediaDetails` nie zastępuje ustawienia `fields` widoku kompaktowego.

Widżety odczytują wyłącznie zapisane statystyki. Nie wykonują aktywnych testów, wyszukiwania w indeksatorach ani poleceń czyszczenia. Jackett i Kavita w razie potrzeby korzystają ze zwykłego uwierzytelnienia. Szczegóły odświeżane są co minutę. Brak API lub błąd jest sygnalizowany zamiast nieprawdziwych danych; opcjonalne, niedostępne wartości liczbowe są pomijane. Zainstalowane wersje aplikacji mogą się różnić od opisanych kontraktów i wymagają odbioru na działających instancjach użytkownika.
