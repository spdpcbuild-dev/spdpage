[English](streaming-history.md) | **Polski**

# Zbiorcza historia transmisji i słuchania

Cztery istniejące widżety otrzymują niezależnie włączane wykresy obserwacji. Wykorzystują dotychczasowe źródło, dane logowania i zapytania widoku kompaktowego, bez dodatkowych żądań monitorujących ani pobierania historii odtwarzania. Brak pomiaru to luka, nie zero.

| Widżet | Obserwacje rozszerzone | Prywatność i zakres |
| --- | --- | --- |
| Dispatcharr | Skonfigurowane kanały, aktywne transmisje, łączna liczba klientów i suma zgłoszonej przepływności | Domyślna odpowiedź zawiera tylko agregaty. Wcześniejsza jawnie włączona lista nazw transmisji jest dostępna bez rekordów klientów, IP, danych logowania i URL. Starsza odpowiedź bez liczbowej przepływności nie otrzymuje sztucznego pomiaru. |
| Tracearr | Aktywne transmisje, transkodowanie, odtwarzanie bezpośrednie i łączna zgłoszona przepływność | Domyślny rozszerzony widok korzysta z zapytania o podsumowanie. Jawnie zapisane szczegóły/oba widoki zachowują listę tytułów kompaktowych; nazwy użytkowników wymagają osobnego istniejącego przełącznika. Bez IP, urządzeń, identyfikatorów i surowych URL w historii rozszerzonej. Przepływność pochodzi z udokumentowanego, zaokrąglonego formatu API; kreska oznacza brak pomiaru. |
| xTeVe | Wszystkie dostępne, aktywne po filtracji i zmapowane XEPG strumienie | Dotychczasowe polecenie statusu tylko do odczytu. Bez URL playlisty, tokenów i treści w wykresie lub danych przeglądarki. Licznik aktywnych oznacza strumienie po filtracji, nie osoby oglądające. |
| YourSpotify | Suma odtworzeń i czasu (sekundy) oraz liczba różnych wykonawców w istniejącym przedziale | Wszystkie przełączniki historii są **domyślnie wyłączone**. Włącz jawnie tylko wybrane agregaty. Bez nazw utworów/wykonawców, identyfikatorów i pojedynczych sesji słuchania. |
| Stash | Odłożony | Istniejące jednorazowe API statystyk łączy metadane pamięci z prywatnymi licznikami odtwarzania. Ta partia nie odczytuje dodatkowych danych ani nie tworzy wykresów treści i prywatnych liczników. Dotychczasowy kompakt pozostaje bez zmian. |

## Kontrakty API

- [Dispatcharr – implementacja statusu kanałów](https://github.com/Dispatcharr/Dispatcharr/blob/main/apps/proxy/live_proxy/channel_status.py) — dotychczasowe `GET /proxy/ts/status` (client_count, avg_bitrate_kbps) i lista kanałów. Przepływność to suma odczytów strumieni, bez mnożenia przez klientów.
- [Tracearr – publiczne trasy v1](https://github.com/connorgallopo/Tracearr/blob/main/apps/server/src/routes/public.ts) i [formatter przepływności](https://github.com/connorgallopo/Tracearr/blob/main/packages/shared/src/constants.ts) — tylko do odczytu `GET /api/v1/public/streams?summary=true` dla podsumowania; ten sam endpoint bez summary dla dotychczasowych szczegółów.
- [xTeVe – API statusu](https://github.com/xteve-project/xTeVe-Documentation/blob/master/en/configuration.md#api---xteve-status) — dotychczasowe `POST /api/` z poleceniem `{"cmd":"status"}` tylko do odczytu.
- [YourSpotify – trasy](https://github.com/Yooooomi/your_spotify/blob/master/apps/server/src/routes/spotify.ts) i [zapytania zbiorcze](https://github.com/Yooooomi/your_spotify/blob/master/apps/server/src/database/queries/stats.ts) — istniejące GET `songs_per`, `time_per`, `different_artists_per` z wybranym przedziałem; milisekundy przeliczane na sekundy.

Etykiety są we wszystkich sześciu językach. Testy offline wykorzystują przykładowe odpowiedzi zgodne z kontraktem. Odbiór na działających instancjach pozostaje do wykonania.
