[English](netdata.md) | **Polski** · [Wszystkie widgety](README.pl.md)

# Netdata
Wybierz typ widgetu `netdata` i bazowy URL lokalnego Agenta lub Parent (zwykle port 19999). Domyślny kafel pokazuje ostrzeżenia, alarmy krytyczne, wykorzystanie lokalnego CPU i RAM. Zapisany wcześniej wybór pól pozostaje bez zmian. CPU/RAM dotyczą lokalnego Agenta, nie sumy monitorowanych hostów. Brak danych nie jest zerem.

Włącz widok rozszerzony, zapisz usługę i otwórz ponownie jej edytor, by wykryć monitorowane hosty. Zaznacz jeden lub wiele hostów (również samego Parenta), wybierz host w katalogu metryk, wyszukuj wszystkie dostępne identyfikatory wykresów, konteksty, rodziny i wymiary. Każdy wykres ma osobne przełączniki aktualnego odczytu i wykresu historycznego. Wybory są przypisane do hosta, identyczne nazwy metryk na różnych hostach nie są sumowane.

Globalne ustawienia wykresów w sekcji Hosty i dyski określają zakres i odświeżanie: na żywo (60 obserwacji w ustawionym interwale) lub ostatnie 24 godziny. Punkty pochodzą z bazy Netdata, nie z rejestrowania danych przez SPDpage; brak historii jest sygnalizowany. Wykresy korzystają z maksymalnie 60 punktów, odczyt jest pobierany oddzielnie z ostatnich 15 sekund. Pobierane są tylko cztery wybrane wykresy na widocznej stronie; wymiary także mają paginację. Stan hosta pochodzi z raportowanej dostępności, starsze dane bez jednoznacznego statusu mają oznaczenie Nieznany. Lokalny agent jest odczytywany bezpośrednio, a żądania dotyczące dzieci pozostają na skonfigurowanym Parent.

Integracja tylko do odczytu wykorzystuje [REST API Agenta](https://learn.netdata.cloud/docs/developer-and-contributor-corner/rest-api/queries/): `/api/v1/info`, `/api/v1/charts`, `/api/v1/data`; przy braku katalogu starszego API (404) przechodzi na konteksty i dane v3. Identyfikatory hostów i wykresów są weryfikowane względem zwróconego katalogu. Nie wymaga konta Netdata Cloud ani żądań sterujących.

Przykład:
```yaml
widget:
  type: netdata
  url: http://netdata.local:19999
  extended: true
  fields: [warnings, criticals, cpu, ram]
```
Edytor zapisuje wybory hostów, odczytów i wykresów w ustawieniach będących ciągami JSON (`netdataHosts`, `netdataReadings`, `netdataCharts`) z wykrytymi identyfikatorami. Nie kopiuj identyfikatorów hostów z innej instalacji.

Katalog jest podzielony na procesor, pamięć RAM/swap, dyski, sieć, sprzęt, kontenery, aplikacje, monitoring Netdata i pozostałe metryki. Można filtrować kategorię oraz szukać po czytelnej nazwie, oryginalnym tytule, identyfikatorze, rodzinie i wymiarach. Typowe mierniki mają tłumaczenia; nieznane kolektory zachowują opisowy tytuł Netdata. Identyfikatory techniczne pozostają dostępne wyszukiwarką oraz w dymku, a zapisane wybory są zachowane.

**Ruch sieciowy (RX/TX):** szybki wybór rzeczywistej łącznej przepustowości fizycznych interfejsów (`system.net`) albo per interfejs (`net.net`); także agregaty IPv4/IPv6, jeśli występują. Ruch przychodzący i wychodzący opisano i wyświetlamy jako dodatnie wartości w oryginalnej jednostce prędkości. Jest to faktyczny ruch, nie wynegocjowana prędkość łącza (`net.speed`). Brak odczytu pozostaje brakiem danych.

Wykrywanie hostów sprawdza aktualne listy węzłów v3/v2 i łączy je ze starszą listą v1. Można wybrać wiele hostów, również Windows i Linux, jeśli są raportowane, z zachowaniem stabilnych identyfikatorów. Niezależne hosty widoczne wyłącznie w Cloud nie są zwracane przez lokalne API Agenta: skonfiguruj streaming do Parent albo dodaj osobny widget z adresem każdego Agenta.
