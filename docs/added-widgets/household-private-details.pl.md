[English](household-private-details.md) | **Polski** · [Wszystkie dodane widżety](README.pl.md)

# Prywatne widżety domowe, subskrypcyjne i zdrowotne

Tryb rozszerzony korzysta ze wspólnej listy trybów i przycisku Zapisz, a przełączniki wykresów znajdują się poniżej w opcjach dodatkowych. Wykresy korzystają wyłącznie z istniejących odpowiedzi widżetów podstawowych, tylko do odczytu. Nie pobierają wcześniejszych treści, nie wykonują obliczeń finansowych ani nie oferują akcji dotyczących finansów, zdrowia i pojazdów.

| Widżet | Opcjonalne istniejące odczyty | Domyślne zachowanie rozszerzone |
|---|---|---|
| LubeLogger | Liczba pojazdów (tryb wszystkich), łączne liczniki serwisów i przypomnień zgodnie z wybranym ID pojazdu | Wszystkie wykresy wyłączone. Bez nazw pojazdów, dat, przebiegów, kwot i notatek w wykresach. |
| Tandoor | Liczniki przepisów, słów kluczowych, użytkowników z istniejących endpointów space/keyword | Początkowo wybrane przepisy i słowa kluczowe. Bez nazw i treści przepisów. |
| Wallos | Wyłącznie liczba aktywnych subskrypcji, gdy istniejący widżet pobiera dane subskrypcji | Wykres wyłączony. Bez kosztów, walut, nazw subskrypcji i terminów odnowień w wykresach. |
| Ghostfolio | Dotychczasowe wartości procentowe wyniku za dziś, rok i maksymalny okres, wg wersji dostawcy | Wszystkie wykresy wyłączone. Bez majątku netto, składników portfela, inwestycji, historii transakcji, sum walutowych i porównań. |
| SparkyFitness | Dotychczasowe odczyty zjedzonych, spalonych i pozostałych kalorii oraz kroków | Wszystkie wykresy wyłączone. Bez nowych wskaźników zdrowotnych, posiłków, profili i celów. |
| Firefly III | **Odłożony** | Majątek netto i budżet są już w trybie podstawowym. Nie wprowadzono dodatkowej historii finansowej ani obliczeń wymagających rozróżnienia walut. |
| ntfy | **Odłożony** | Istniejący endpoint najnowszego powiadomienia zwraca prywatne wiadomości, nie ograniczone agregaty. Widok rozszerzony nie pobiera treści wiadomości, tagów, tematów ani historii cache. Tryb podstawowy pozostaje bez zmian. |

W LubeLogger, Wallos, Ghostfolio i SparkyFitness samo przełączenie na tryb rozszerzony **nie** rozpoczyna zbierania danych do wykresów. Włącz wybrane wykresy osobno w opcjach dodatkowych; wyłączenie wszystkich czyści ich historię w ramach strony. Próbki są przechowywane wyłącznie w pamięci, podczas otwarcia panelu, bez odtwarzania wcześniejszych danych. Nieznane, nieprawidłowe i niedostępne odczyty są pomijane.

Wykresy korzystają jedynie z istniejących kontraktów API: [LubeLogger API](https://docs.lubelogger.com/Advanced/API/), dotychczasowe liczniki space i keyword Tandoor, [źródło API subskrypcji Wallos](https://github.com/ellite/Wallos/blob/main/api/subscriptions/get_subscriptions.php), [serwis portfela Ghostfolio](https://github.com/ghostfolio/ghostfolio/blob/main/apps/api/src/app/portfolio/portfolio.service.ts), oraz istniejąca ścieżka statystyk panelu SparkyFitness. [Dokumentacja ntfy](https://docs.ntfy.sh/subscribe/api/#fetch-latest-message) potwierdza, że aktualne zapytanie zwraca ostatnią wiadomość, a nie licznik. Żaden nowy endpoint usług nie został dodany.

Przykłady świadomego włączenia (wybierz wyłącznie dane, które chcesz lokalnie pokazać):

```yaml
extended: true
metricHistory: wallos.activeSubscriptions
```

```yaml
extended: true
metricHistory: sparkyfitness.steps
```

Nie dodano surowych kwot ani porad finansowych lub zdrowotnych. Istniejące ustawienia widoku podstawowego pozostają bez zmian.
