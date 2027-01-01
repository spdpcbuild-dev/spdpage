[English](netdata.md) | **Polski** · [Wszystkie widgety](README.pl.md)

# Netdata
Wybierz typ widgetu `netdata` i bazowy URL lokalnego Agenta lub Parent (zwykle port 19999). Domyślny kafel pokazuje ostrzeżenia, alarmy krytyczne, wykorzystanie lokalnego CPU i RAM oraz niezależne kwadraty pobierania (RX) i wysyłania (TX). Dokładnie dawny czteropolowy układ domyślny zyskuje RX/TX; własne wybory pozostają bez zmian. Każde pole można wyłączyć. CPU/RAM dotyczą lokalnego Agenta, nie sumy monitorowanych hostów. Brak danych nie jest zerem.

Włącz widok rozszerzony, zapisz usługę i otwórz ponownie jej edytor, by wykryć monitorowane hosty. Zaznacz jeden lub wiele hostów (również samego Parenta), wybierz host w katalogu metryk, domyślnie zobaczysz najprzydatniejsze mierniki CPU, RAM, dysków, sieci, temperatury oraz wszystkie wcześniej wybrane. Przełącz „Pokaż pełny katalog”, aby wyszukiwać wszystkie identyfikatory wykresów, konteksty, rodziny i wymiary. Każdy wykres ma osobne przełączniki aktualnego odczytu i wykresu historycznego. Wybierasz wspólny zestaw mierników raz; wszystkie zaznaczone hosty, także nowo dodane, dziedziczą go. W rozszerzonym widoku przełączasz zakładki hostów. Brak identycznego miernika albo host offline nie jest zerem. Nie zgadujemy innego dysku/interfejsu o odmiennym identyfikatorze.

Globalne ustawienia wykresów w sekcji Hosty i dyski określają zakres i odświeżanie: na żywo (60 obserwacji w ustawionym interwale) lub ostatnie 24 godziny. Punkty pochodzą z bazy Netdata, nie z rejestrowania danych przez SPDpage; brak historii jest sygnalizowany. Wykresy korzystają z maksymalnie 60 punktów, odczyt jest pobierany oddzielnie z ostatnich 15 sekund. Pobierane są tylko cztery wybrane wykresy na widocznej stronie; wymiary także mają paginację. Stan hosta pochodzi z raportowanej dostępności, starsze dane bez jednoznacznego statusu mają oznaczenie Nieznany. Lokalny agent jest odczytywany bezpośrednio, a żądania dotyczące dzieci pozostają na skonfigurowanym Parent.

Integracja tylko do odczytu wykorzystuje [REST API Agenta](https://learn.netdata.cloud/docs/developer-and-contributor-corner/rest-api/queries/): `/api/v1/info`, `/api/v1/charts`, `/api/v1/data`; przy braku katalogu starszego API (404) przechodzi na konteksty i dane v3. Identyfikatory hostów i wykresów są weryfikowane względem zwróconego katalogu. Nie wymaga konta Netdata Cloud ani żądań sterujących.

Przykład:
```yaml
widget:
  type: netdata
  url: http://netdata.local:19999
  extended: true
  fields: [warnings, criticals, cpu, ram, rx, tx]
  netdataTrafficUnit: auto # lub bit/s, kbit/s, Mbit/s, Gbit/s, B/s, kB/s, MB/s, GB/s
```
Edytor zapisuje hosty i wspólne identyfikatory odczytów i wykresów w ustawieniach JSON (`netdataHosts`, `netdataReadings`, `netdataCharts`). Poprzednie pary host/wykres są łączone bez utraty wybranych mierników. Nie kopiuj identyfikatorów hostów z innej instalacji.

Katalog jest podzielony na procesor, pamięć RAM/swap, dyski, sieć, sprzęt, kontenery, aplikacje, monitoring Netdata i pozostałe metryki. Można filtrować kategorię oraz szukać po czytelnej nazwie, oryginalnym tytule, identyfikatorze, rodzinie i wymiarach. Typowe mierniki mają tłumaczenia; nieznane kolektory zachowują opisowy tytuł Netdata. Identyfikatory techniczne pozostają dostępne wyszukiwarką oraz w dymku, a zapisane wybory są zachowane.

**Ruch sieciowy (RX/TX):** w kategorii Sieć wybierz rzeczywistą łączną przepustowość fizycznych interfejsów (`system.net`) albo per interfejs (`net.net`), z osobnym odczytem i wykresem. Kwadraty podstawowe pokazują łączny bieżący ruch lokalnego agenta, nie wynegocjowaną prędkość łącza (`net.speed`). W opcjach podstawowych wybierz automatyczne skalowanie bit/s, konkretne jednostki bitowe lub bajtowe; ten sam wybór obejmuje osie wykresów i odczyty rozszerzone. Wartości TX pokazywane przez źródło ze znakiem minus prezentujemy jako dodatnią wielkość prędkości. Brak odczytu pozostaje brakiem danych.

Wykrywanie hostów sprawdza aktualne listy węzłów v3/v2 i łączy je ze starszą listą v1. Można wybrać wiele hostów, również Windows i Linux, jeśli są raportowane, z zachowaniem stabilnych identyfikatorów. Niezależne hosty widoczne wyłącznie w Cloud nie są zwracane przez lokalne API Agenta: skonfiguruj streaming do Parent albo jawnie dodaj adres LAN/VPN oddzielnego Agenta w tym widgecie. Zapisany dodatkowy agent pozostaje na liście nawet offline.

[Dodatkowe niezależne agenty LAN/VPN](netdata-agents.pl.md) — configuration / konfiguracja.
