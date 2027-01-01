[English](uptimekuma.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Uptime Kuma

Widget korzysta wyłącznie ze wskazanej **publicznej strony statusu**, nie z API administracyjnego. Użyj aktualnego adresu bazowego i dokładnego identyfikatora (slug) z `/status/<slug>`. Nie potrzeba klucza API, konta ani uprawnień do zapisu.

W edytorze SPDpage włącz **Rozszerzony**, aby zobaczyć listę monitorów. Pola **Grupy do pokazania** oraz **Monitory do pokazania** przyjmują wiele nazw lub ID oddzielonych przecinkami. Dopasowanie jest dokładne, bez rozróżniania wielkości liter; puste pole oznacza wszystkie. Oba filtry stosuje się łącznie, także w zbiorczych licznikach. Grupy bez pasujących monitorów nie są wyświetlane, a monitor opublikowany w dwóch grupach jest liczony tylko raz w podsumowaniu.

## Wszystkie ustawienia

| Ustawienie | Znaczenie |
|---|---|
| `kumaShowGroups`, `kumaShowMonitors` | Nagłówki grup i kafelki monitorów |
| `kumaStatus`, `kumaType`, `kumaLastCheck` | Bieżący rzeczywisty stan (działa/nie działa/oczekuje/konserwacja/nieznany), typ i czas ostatniego pomiaru |
| `kumaUptime` | Opublikowana dostępność z 24 godzin; kreska przy braku danych |
| `kumaCurrentPing`, `kumaAveragePing` | Ostatni pomiar czasu odpowiedzi i średnia arytmetyczna dostępnych wartości z wybranej historii; rzeczywiste zero pozostaje zerem |
| `kumaHistoryCount` | Liczba ostatnich pomiarów, od 1 do 100 (domyślnie 30). Jeżeli jest ich mniej, widget wyświetli wszystkie dostępne. |
| `kumaHistory`, `kumaChart` | Niezależne przełączniki kwadratów statusu i wykresu opóźnień na rzeczywistych danych; brakujące pomiary nie są interpolowane |
| `kumaIncidents`, `kumaIncidentHistory`, `kumaMaintenance` | Aktywne przypięte incydenty, opcjonalna historia pierwszych dziesięciu publicznych incydentów i trwające prace serwisowe z datami; dotyczą całej strony, a nie filtrów monitora |
| `kumaCertificate`, `kumaTags`, `kumaUrl` | Ważność certyfikatu, tagi i publiczny adres URL tylko jeśli Kuma je publikuje. Niepotwierdzona ważność nie oznacza wygaśnięcia certyfikatu. |

Domyślnie wszystkie przełączniki są włączone poza typem monitora, wykresem opóźnień i historią incydentów. Podstawowy widget zachowuje działające, niedziałające i dostępność; można włączyć również oczekujące, konserwację oraz nieznane. Licznik aktywnych incydentów pojawia się automatycznie, chyba że samodzielnie wybierzesz pola. DOWN liczy tylko rzeczywiście niedziałające monitory; brak pomiaru oznacza UNKNOWN. Ogólna dostępność to średnia dostępnych wartości monitorów z 24 godzin, nie ważony SLA.

```yaml
widget:
  type: uptimekuma
  url: http://uptimekuma.host.or.ip:port
  slug: statuspageslug
  extended: true
  kumaGroups: "Serwery, 2"
  kumaMonitors: "NAS, 21"
  kumaHistoryCount: 100
  kumaHistory: true
  kumaChart: true
  kumaIncidentHistory: true
  fields: ["up", "down", "pending", "maintenance", "unknown", "uptime", "incident"]
```

Publiczne endpointy GET `/api/status-page/<slug>`, `/api/status-page/heartbeat/<slug>` i (tylko dla włączonej historii incydentów) `/api/status-page/<slug>/incident-history` sprawdzono w [kodzie wersji 2.5.13 Uptime Kuma](https://github.com/louislam/uptime-kuma/blob/2.5.13/server/routers/status-page-router.js). Starsze serwery bez historii incydentów informują o niedostępności tej funkcji bez utraty danych monitorów. Prywatne dane monitorów, hasła, wiadomości pomiarowe i prywatne adresy nie są pobierane. SPDpage nie edytuje monitorów ani nie uruchamia testów.
