# Integracje bezpieczeństwa sieci — widoki rozszerzone

[English version](network-security.md)

Dotychczasowe widgety kompaktowe, adresy i opcje uwierzytelniania pozostają bez zmian. Włącz tryb rozszerzony i wybierz sekcje we wspólnym edytorze. Limit listy (1–20) ogranicza wyłącznie listy, a liczniki agregowane zachowują wskazany zakres. Widoki nie udostępniają sterowania, zmian konfiguracji, surowych logów ani nowych pól danych dostępowych.

| Integracja | Dane rozszerzone i zweryfikowane API tylko do odczytu |
| --- | --- |
| Tailscale | Autoryzacja wskazanego urządzenia, połączenie z serwerem kontrolnym, flagi aktualizacji/wygasania, OS i wersja klienta, raportowane daty oraz liczba tras podsieci rozgłaszanych/włączonych. [Oficjalny klient API](https://github.com/tailscale/tailscale-client-go-v2/blob/main/devices.go). Bez identyfikatorów urządzeń, użytkowników, adresów IP, tagów i kluczy w odpowiedzi rozszerzonej. |
| Gluetun | Stan usług VPN/DNS, kraj i region wyjścia VPN, liczba przekazanych portów (bez numerów). [Oficjalny serwer kontrolny](https://github.com/qdm12/gluetun-wiki/blob/main/setup/advanced/control-server.md). Bieżące GET VPN korzysta z udokumentowanego starszego GET tylko przy braku endpointu. Bez ustawień i ścieżek sterowania. |
| Cloudflared | Stan skonfigurowanego tunelu, liczba zwróconych konektorów i połączeń, liczby aktywnych/oczekujących przy kompletnych polach statusu, ograniczona lista lokalizacji Cloudflare, wersji, architektur i dat nawiązania. [API połączeń Cloudflare Tunnel](https://developers.cloudflare.com/api/tunnels/connections/methods/list/). Liczniki dotyczą danych zwróconych, nie zakładanej sumy stron. Bez adresów źródłowych, identyfikatorów kont/tuneli/konektorów i konfiguracji. |
| CrowdSec | Lokalne alerty z ostatnich 24 h, maksymalnie 500; liczniki symulacji/zdarzeń jeśli są dostępne oraz agregaty publicznych scenariuszy CrowdSec. Własne scenariusze są grupowane anonimowo. [Uwierzytelnianie Local API](https://docs.crowdsec.net/docs/local_api/authentication/), [model alertu](https://github.com/crowdsecurity/crowdsec/blob/master/pkg/models/alert.go). Bez źródeł, adresów, tożsamości, surowych wiadomości, zdarzeń i tekstu logów. Limit 500 wyświetla 500+. |
| NextDNS | Dla wybranego profilu: status z 24 h, rozkład protokołów DNS i typów rekordów, szyfrowanie i DNSSEC. [Oficjalna dokumentacja analityki](https://docs.nextdns.io/api-reference/analytics/status). Liczniki DNSSEC obejmują tylko dokumentowane odpowiedzi default/allowed. Bez domen, urządzeń, adresów IP i logów. |

Hosty API dostawców Tailscale, Cloudflare i NextDNS są ustawione na dokumentowane adresy HTTPS. Uwierzytelnianie sesji CrowdSec korzysta z ograniczonej pamięci logowania po stronie serwera. Odczyty to wyłącznie GET. Brak danych nie jest zastępowany wymyślonym stanem ani zerem. Przykładowe dane testowe sprawdzają kontrakty odpowiedzi, ale nie są testem akceptacyjnym działających usług.
