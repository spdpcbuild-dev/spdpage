[English](quote-details.md) | **Polski**

# Opcjonalne szczegóły notowań i istniejące widoki list

Widgety CoinMarketCap i Stocks mogą opcjonalnie pokazywać dodatkowe wartości dla tych samych skonfigurowanych symboli lub listy obserwowanych instrumentów bez dodatkowych zapytań API. Ich standardowe widoki dla poprawnych notowań pozostają bez zmian. Użyj istniejącego pola **Widok** w edytorze widgetu, wybierz niezależnie dodatkowe pola i zapisz. Pola służą wyłącznie do prezentacji danych i nie oferują funkcji transakcyjnych, portfela, rekomendacji, wykresów świecowych ani danych historycznych.

- **CoinMarketCap:** bieżąca odpowiedź notowania zawiera już zmiany procentowe dla 1 godziny, 24 godzin, 7 dni i 30 dni, wykorzystywane przez istniejący wybór przedziału. Widok rozszerzony pokazuje wybrane przedziały równocześnie. Brakujące procenty pozostają niedostępne; instrument bez odczytu dla kompaktowego przedziału może pojawić się w widoku rozszerzonym, jeśli zgłoszono inny wybrany przedział.
- **Stocks:** istniejące [API Finnhub Quote](https://finnhub.io/docs/api#quote) zwraca otwarcie, maksimum i minimum dnia, poprzednie zamknięcie i bezwzględną dzienną zmianę ceny. Te raportowane wartości można wybierać niezależnie. Ceny są zgodne z dotychczasową konwencją USD widgetu dla amerykańskich akcji. Brakujące lub zerowe wartości zastępcze ceny są niedostępne, a rzeczywista zerowa zmiana dzienna pozostaje ważna. Bez dodatkowych zapytań, spekulacyjnych danych i wskaźników kupna lub sprzedaży.

Przykładowe właściwości dodawane w `services.yaml` pod już skonfigurowanym widgetem:

```yaml
# CoinMarketCap
extended: true
quoteDetails: day,week,month
```

```yaml
# Stocks
extended: true
quoteDetails: open,high,low,previous,change
```

Ustaw `quoteDetails: none`, aby nie pokazywać dodatkowych pól. Domyślny jest standardowy widok niezależnie od preferencji szczegółów.

## Calendar i Feed

Calendar już zapewnia widok miesiąca i agendy, ze skonfigurowanymi wydarzeniami integracji i zakresem dat. Powielona agenda nie wniosłaby użytecznych informacji i mogłaby powielić prywatne wydarzenia. Nie dodano źródeł kalendarza, szerszego zakresu ani dodatkowych metadanych wydarzeń.

Feed już udostępnia listę lub siatkę, konfigurację limitu wpisów i widoczności obrazów. Jego proxy zwraca tylko skonfigurowaną, ograniczoną liczbę pozycji. Powielona lista rozszerzona nie dostarczyłaby dodatkowych danych, a pobieranie pełnych artykułów lub rozszerzenie zakresu feedu nie jest uzasadnione. Dla tych dwóch widgetów nie dodano osobnego trybu rozszerzonego.

Walidacja wykorzystuje publiczne kontrakty API i deterministyczne dane testowe; nie przeprowadzono niezależnego testu usług notowań z uwierzytelnieniem ani prywatnych integracji kalendarza/feedu.
