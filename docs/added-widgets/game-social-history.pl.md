[English](game-social-history.md) | **Polski**

# Serwery gier, instancja społecznościowa i liczniki deweloperskie

Pięć dotychczasowych widżetów otrzymuje niezależne wykresy **Historii obserwacji** w widoku rozszerzonym. Wykorzystują dotychczasowy URL, typ serwera i dane logowania; obserwują te same odpowiedzi widoku kompaktowego bez dodatkowych żądań.

| Widżet | Obserwacje liczbowe |
| --- | --- |
| GameDig | Bieżąca liczba graczy, maksymalna liczba graczy, boty, opóźnienie odpowiedzi (ms) |
| Minecraft | Bieżąca liczba graczy i opóźnienie (ms); maksymalna liczba pozostaje widoczna w proporcji graczy w widoku kompaktowym |
| Mastodon | Liczba użytkowników instancji, opublikowanych statusów i znanych domen |
| Azure DevOps | Pull requesty zwrócone przez istniejące zapytanie skonfigurowanego repozytorium, PR-y przypisane skonfigurowanemu kontu i PR-y z głosem akceptacji w zwróconej odpowiedzi. Są to liczniki istniejącej odpowiedzi, a nie osobno stronicowana pełna suma. |
| GitLab | Liczniki powiązań skonfigurowanego użytkownika: projekty, merge requesty, zgłoszenia i grupy |

Historia powstaje lokalnie w bieżącej sesji pulpitu z prawdziwych obserwacji. Brak odpowiedzi, niedostępność serwera gry i niedostępne pola są lukami, nigdy zerem; rzeczywiście zgłoszone zero trafia na wykres. Wykresy i pola kompaktowe są niezależne. Nie pobieramy danych historycznych i nie wymagamy nowych uprawnień API. Wykresy nie zawierają nazw użytkowników/graczy, tytułów PR, identyfikatorów ani prywatnych wpisów. Próbki graczy Minecraft są pomijane przed wysłaniem informacji do przeglądarki. Mastodon zwraca jedynie dotychczasowe liczniki zbiorcze, bez danych kontaktowych i treści.

## API tylko do odczytu

- [Odpowiedź GameDig](https://github.com/gamedig/node-gamedig/blob/master/README.md) (zapytanie do skonfigurowanego serwera gry).
- [Dokumentacja MinecraftStatusPinger](https://github.com/woodendoors7/MinecraftStatusPinger) (stan/ping skonfigurowanego serwera).
- [Mastodon V1 Instance](https://docs.joinmastodon.org/entities/V1_Instance/) (`GET /api/v1/instance`).
- [Azure DevOps Get Pull Requests](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-requests/get-pull-requests?view=azure-devops-rest-7.1) (istniejące GET repozytorium i stan pipeline; bez modyfikacji).
- [GitLab API – liczniki powiązań użytkownika](https://docs.gitlab.com/api/users/#retrieve-a-count-of-a-users-projects-groups-issues-and-merge-requests) (istniejące `GET /users/:id/associations_count`, wymaga właściwego użytkownika lub uprawnionego administratora).

We wszystkich sześciu językach używamy dotychczasowych przetłumaczonych etykiet. Odbiór na działających instancjach użytkownika pozostaje do wykonania; testy offline używają odpowiedzi testowych zgodnych z kontraktem, nie danych produkcyjnych.
