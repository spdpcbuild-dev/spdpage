# Network integrations — extended views

Compact widgets remain unchanged. Edit the service widget and enable extended mode; choose the maximum number of rows (1–20) and independently enable the offered sections. Existing URL and credentials are reused on the server. These are read-only views, not administration tools.

| Widget | Extended view / documented API |
| --- | --- |
| Gitea | Public repository list sorted by update time, issue/PR counts when supplied, version and most recent public update. [Repository search](https://docs.gitea.com/api/operations/repo-search/). Private repository names are excluded by default; only enable the explicit visibility setting if dashboard viewers may see them. |
| Caddy | Active requests and remembered passive-check failures per anonymous upstream. [GET /reverse_proxy/upstreams](https://caddyserver.com/docs/api#get-reverse_proxyupstreams). No route paths, raw config, access logs, or health guarantees; backend host:port is hidden by default and can be explicitly enabled; counters are instantaneous, not historical totals. |
| AdGuard Home | Filter breakdown, anonymized ranked client counts and DNS queries/blocked totals per reported period. [GET /control/stats](https://github.com/AdguardTeam/AdGuardHome/blob/master/openapi/openapi.yaml). No client addresses, domain names, or query logs. |
| MikroTik | CPU, RAM/disk capacity and interface name/type/state and cumulative RX/TX bytes where RouterOS supplies them. [RouterOS REST](https://help.mikrotik.com/docs/spaces/ROS/pages/47579162/REST%2BAPI) and [interface counters](https://help.mikrotik.com/docs/spaces/ROS/pages/139526175/Interface%20stats%20and%20monitor-traffic). Read-only RouterOS user recommended. |
| Home Assistant | Explicitly selected entity IDs only, current state, name and unit. [GET /api/states/entity_id](https://developers.home-assistant.io/docs/api/rest/). No discovery of personal/location entities, raw attributes, or controls. Keep the token private and select only entities appropriate for dashboard viewers. |

Unsupported fields are not estimated. Failed sections distinguish missing data from zero; other sections remain available.

# Integracje sieciowe — widoki rozszerzone

Widoki kompaktowe pozostają bez zmian. W edycji widgetu włącz tryb rozszerzony, wybierz maksymalną liczbę wierszy (1–20) i niezależnie włącz dostępne sekcje. Dotychczasowy adres i dane uwierzytelniające są używane po stronie serwera. Widoki służą wyłącznie do odczytu.

| Widget | Widok rozszerzony |
| --- | --- |
| Gitea | Publiczne repozytoria według ostatniej aktualizacji, dostępne liczniki zgłoszeń/PR, wersja i najnowsza aktualizacja. Prywatne repozytoria domyślnie ukryte. Włącz ich widoczność tylko dla uprawnionych użytkowników dashboardu. |
| Caddy | Aktywne żądania oraz zapamiętane błędy kontroli pasywnej anonimowych serwerów zaplecza. Bez konfiguracji i logów. Adres host:port ukryty domyślnie, można świadomie włączyć. Liczniki chwilowe, nie historia ani gwarancja dostępności. |
| AdGuard Home | Statystyki filtrów, anonimowe liczby zapytań czołowych klientów i liczba zapytań DNS/zablokowanych w raportowanych okresach. Bez adresów klientów, nazw domen i logów. |
| MikroTik | CPU, pamięć RAM i dysk oraz nazwy, typ, stan interfejsów i łączne bajty RX/TX, jeśli dostępne. Zalecane konto tylko do odczytu. |
| Home Assistant | Wyłącznie wskazane identyfikatory encji, ich aktualny stan, nazwa i jednostka. Nie pobiera zbiorczo encji osobowych/lokalizacyjnych, wszystkich atrybutów ani nie steruje urządzeniami. |

Niedostępne dane nie są szacowane. Błąd sekcji jest odróżniony od wartości zerowej, a pozostałe sekcje nadal działają.
