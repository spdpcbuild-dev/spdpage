[English](netdata.md) | **Polski** · [Wszystkie widgety](README.pl.md)

# Netdata
Wybierz typ widgetu `netdata` i bazowy URL lokalnego Agenta lub Parent (zwykle port 19999). Domyślny kafel pokazuje ostrzeżenia, alarmy krytyczne, wykorzystanie lokalnego CPU i RAM oraz niezależne kwadraty pobierania (RX) i wysyłania (TX). Dokładnie dawny czteropolowy układ domyślny zyskuje RX/TX; własne wybory pozostają bez zmian. Każde pole można wyłączyć. CPU/RAM dotyczą lokalnego Agenta, nie sumy monitorowanych hostów. Brak danych nie jest zerem.

Zapisz usługę i otwórz ponownie jej edytor, by automatycznie wykryć mierniki lokalnego Agenta pod skonfigurowanym adresem. Nie trzeba wybierać hosta ani przełączać zakładek; nie ma listy dodatkowych agentów. Domyślnie zobaczysz najprzydatniejsze mierniki CPU, RAM, dysków, sieci, temperatury oraz wszystkie wcześniej wybrane. Przełącz „Pokaż pełny katalog”, aby wyszukiwać wszystkie identyfikatory wykresów, konteksty, rodziny i wymiary. Każdy wykres ma osobne przełączniki aktualnego odczytu i wykresu historycznego. Brak danych nie jest zerem.

Globalne ustawienia wykresów w sekcji Hosty i dyski określają zakres i odświeżanie: na żywo (60 obserwacji w ustawionym interwale) lub ostatnie 24 godziny. Punkty pochodzą z bazy Netdata, nie z rejestrowania danych przez SPDpage; brak historii jest sygnalizowany. Wykresy korzystają z maksymalnie 60 punktów, odczyt jest pobierany oddzielnie z ostatnich 15 sekund. Pobierane są tylko cztery wybrane wykresy na widocznej stronie; wymiary także mają paginację. Odczytywany jest tylko skonfigurowany Agent, bez odpytywania dzieci lub hostów widocznych w Cloud.

Integracja tylko do odczytu wykorzystuje [REST API Agenta](https://learn.netdata.cloud/docs/developer-and-contributor-corner/rest-api/queries/): `/api/v1/info`, `/api/v1/charts`, `/api/v1/data`; przy braku katalogu starszego API (404) przechodzi na konteksty i dane v3. Identyfikatory wykresów weryfikowane są na podstawie lokalnego katalogu. Nie wymaga konta Netdata Cloud ani żądań sterujących.

Przykład:
```yaml
widget:
  type: netdata
  url: http://netdata.local:19999
  extended: true
  fields: [warnings, criticals, cpu, ram, rx, tx]
  netdataTrafficUnit: auto # lub bit/s, kbit/s, Mbit/s, Gbit/s, B/s, kB/s, MB/s, GB/s
```
Edytor zapisuje identyfikatory odczytów i wykresów w `netdataReadings` i `netdataCharts`. Poprzednie pary host/wykres są łączone bez utraty wyboru mierników. Dawne ustawienia `netdataHosts` i `netdataAgents` są ignorowane, nie są automatycznie usuwane.

Katalog jest podzielony na procesor, pamięć RAM/swap, dyski, sieć, sprzęt, kontenery, aplikacje, monitoring Netdata i pozostałe metryki. Można filtrować kategorię oraz szukać po czytelnej nazwie, oryginalnym tytule, identyfikatorze, rodzinie i wymiarach. Typowe mierniki mają tłumaczenia; nieznane kolektory zachowują opisowy tytuł Netdata. Identyfikatory techniczne pozostają dostępne wyszukiwarką oraz w dymku, a zapisane wybory są zachowane.

**Ruch sieciowy (RX/TX):** w kategorii Sieć wybierz rzeczywistą łączną przepustowość fizycznych interfejsów (`system.net`) albo per interfejs (`net.net`), z osobnym odczytem i wykresem. Kwadraty podstawowe pokazują łączny bieżący ruch lokalnego agenta, nie wynegocjowaną prędkość łącza (`net.speed`). W opcjach podstawowych wybierz automatyczne skalowanie bit/s, konkretne jednostki bitowe lub bajtowe; ten sam wybór obejmuje osie wykresów i odczyty rozszerzone. Wartości TX pokazywane przez źródło ze znakiem minus prezentujemy jako dodatnią wielkość prędkości. Brak odczytu pozostaje brakiem danych.

Lokalne API Agenta zwraca własne dane oraz, w przypadku Parent, dane przesyłane przez dzieci. Lista Space w Netdata Cloud korzysta z osobnego API. Widget SPDpage celowo odpytuje tylko skonfigurowanego lokalnego Agenta; nie łączy się z Cloud ani nie skanuje innych maszyn.
