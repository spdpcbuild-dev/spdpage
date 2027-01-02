[English](recommended-stack.md) | [Polski](recommended-stack.pl.md)

# Zalecane aplikacje HomeLab

Aby SPDpage stał się naprawdę użytecznym narzędziem do proaktywnego monitorowania infrastruktury oraz usług w Twoim homelabie, zalecam uwzględnienie poniższych aplikacji w swoim zestawie kontenerów. Każda z nich pozwala wykorzystać określone funkcje dashboardu. Dobierz je do swoich potrzeb – żadna nie jest obowiązkową zależnością SPDpage i nie musisz instalować wszystkich.

## Funkcjonalności i zalecane aplikacje

| Funkcjonalność SPDpage | Zalecana aplikacja | Zastosowanie i konfiguracja |
| --- | --- | --- |
| Panel hostów, wykresy CPU/RAM/temperatury i zajętość dysków | [Beszel](https://beszel.dev/) / [Glances](https://github.com/nicolargo/glances) | Źródło danych zdalnego hosta; alternatywy. Lokalny odczyt nie wymaga dodatkowej aplikacji. [Instrukcja](integrations.pl.md#hosty-z-beszela) |
| Dostępność usług, uptime i incydenty | [Uptime Kuma](https://github.com/louislam/uptime-kuma) | Zalecane do monitoringu dostępności: dane strony statusu i rozszerzone szczegóły. [Instrukcja](added-widgets/uptimekuma.pl.md) |
| Automatyczne wykrywanie usług i skrótów | [Caddy](https://caddyserver.com/) | Zalecane do detekcji poprzez eksport aktywnej konfiguracji tylko do odczytu; opcjonalne przy skrótach IP:port. [Instrukcja](spdpage.pl.md#wykrywanie-z-caddy) |
| Stan kontenerów i stacków | [Portainer](https://github.com/portainer/portainer) | Widget odczytuje widoczne środowiska oraz stan kontenerów i stacków; zarządzanie pozostaje w Portainerze. [Instrukcja](added-widgets/portainer.pl.md) |
| Stan kontenerów, logi i aktualizacje obrazów | [Dozzle](https://dozzle.dev/) | Widget pokazuje stan i informacje o aktualizacjach; logi i aktualizowanie są w samym Dozzle. [Instrukcja](added-widgets/dozzle.pl.md) |
| Kondycja dysków SMART | [Beszel](https://beszel.dev/) / [Scrutiny](https://github.com/AnalogJ/scrutiny) | Wystarczy jedno źródło. Opcjonalny widget Scrutiny liczy dyski sprawne, niesprawne i o nieznanym stanie. SMART wymaga zgodnych dysków i dostępu kolektora. [Instrukcja](integrations.pl.md) |
| Status kopii zapasowych | [HBM](https://github.com/spdpcbuild-dev/hbm) | Liczniki wyników kopii i alarmy; wykonywanie i odtwarzanie pozostaje w aplikacji backupu. [Instrukcja](added-widgets/hbm.pl.md) |
| Powiadomienia o awariach | [ntfy](https://ntfy.sh/) / Discord / Telegram | Wybierz jeden skonfigurowany kanał alertów SPDpage. [Instrukcja](integrations.pl.md) |
| Historia prędkości Internetu | [Speedtest Tracker](https://docs.speedtest-tracker.dev/) | Odczyt wyników, prędkości, pingu i ostatnich pomiarów. [Instrukcja](added-widgets/speedtest.pl.md) |
| Statystyki DNS | [AdGuard Home](https://github.com/AdguardTeam/AdGuardHome) / [Pi-hole](https://pi-hole.net/) | Wybierz widget zgodny z używanym serwerem DNS. [Instrukcja](widgets/services/adguard-home.md) |
| Dostępność urządzeń w sieci | [NetMap](https://github.com/xoriin/NetMap) | Liczba urządzeń, online/offline i czas odpowiedzi. [Instrukcja](added-widgets/netmap.pl.md) |
| Zaawansowane mierniki systemowe | [Netdata](https://www.netdata.cloud/) | Opcjonalne mierniki i wykresy lokalnego Agenta, w tym sieć RX/TX. [Instrukcja](added-widgets/netdata.pl.md) |
| Monitoring UPS i wykresy zasilania | [PeaNUT](https://github.com/Brandawg93/PeaNUT) + [NUT](https://networkupstools.org/) | Opcjonalne; wymaga obsługiwanego UPS i NUT. Pola zależą od sprzętu. [Instrukcja](added-widgets/peanut.pl.md) |
