# DNS, reverse proxy i VPN mesh — widoki rozszerzone

[English version](network-extra.md)

Dotychczasowe widgety kompaktowe pozostają bez zmian. Ustaw adres usługi i dane dostępowe w istniejącym edytorze, zapisz, następnie wybierz sekcje dodatkowe i limit listy od 1 do 20. Widok rozszerzony pozostaje na dashboardzie niezależnie od ustawienia podglądu widgetów.

| Integracja | Dodatkowe szczegóły tylko do odczytu |
| --- | --- |
| Pi-hole 5 | Podsumowanie DNS, filtrowania, pamięci podręcznej, przekazywania i klientów z dotychczasowego API. |
| Pi-hole 6 | Podsumowanie DNS, liczby typów zapytań i ostatnie zagregowane okresy aktywności. Hasło aplikacyjne służy wyłącznie do uwierzytelniania sesji. Bez odczytu indywidualnych domen/klientów. [Schemat statystyk](https://github.com/pi-hole/FTL/blob/master/src/api/docs/content/specs/stats.yaml), [schemat historii](https://github.com/pi-hole/FTL/blob/master/src/api/docs/content/specs/history.yaml). |
| Technitium DNS | Liczniki wyników i źródeł zapytań, strefy, wpisy cache i aktywność agregowana dla skonfigurowanego okresu/węzła. [API statystyk](https://github.com/TechnitiumSoftware/DnsServer/blob/master/APIDOCS.md#get-stats). |
| Traefik | Liczniki konfiguracji HTTP/TCP/UDP oraz ograniczone listy stanów routerów i usług HTTP. Stan konfiguracji nie jest potwierdzeniem dostępności zaplecza. [API dashboardu](https://doc.traefik.io/traefik/reference/install-configuration/api-dashboard/). |
| Nginx Proxy Manager | Stan włączenia hosta proxy, status zgłaszany przez Nginx, konfiguracja TLS i lista wygaśnięć certyfikatów. [Oficjalny schemat API](https://github.com/NginxProxyManager/nginx-proxy-manager/blob/v2/backend/schema/swagger.json). |
| NetBird | Liczba peerów, stan online/offline/nieznany, wygasłe logowanie, ostatnia obecność i OS/wersja klienta. [API peerów](https://docs.netbird.io/api/resources/peers). |
| Headscale | Liczniki, stan węzłów API v1, ostatnia obecność, wygaśnięcie klucza oraz liczba zatwierdzonych tras bez ich adresów. [Kontrakt API v1](https://github.com/juanfont/headscale/blob/v0.28.0/proto/headscale/v1/headscale.proto), [schemat węzła](https://github.com/juanfont/headscale/blob/v0.28.0/proto/headscale/v1/node.proto). Jeżeli serwer nie obsługuje tego API, widget sygnalizuje niedostępność; nie zgaduje nowego API. |

Nazwy hostów i urządzeń są domyślnie ukryte. Włącz osobne ustawienie widoczności wyłącznie wtedy, gdy wszyscy użytkownicy dashboardu mogą je zobaczyć. Do przeglądarki nie trafiają surowe konfiguracje proxy, logi zapytań DNS, adresy klientów, identyfikatory użytkowników, klucze, certyfikaty, dane logowania i adresy tras. POST służy tylko do uwierzytelniania sesji Pi-hole/NPM, a odczyt danych korzysta wyłącznie z GET. Brak danych nie jest zastępowany wymyślonym stanem ani zerem. Przykładowe dane testowe odzwierciedlają kontrakty API, nie są testem akceptacyjnym działających usług.
