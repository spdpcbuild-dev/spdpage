# Widgety administracji sieciowej

[English](network-admin.md)

Widoki rozszerzone tylko do odczytu (widoki kompaktowe bez zmian) korzystają z zapisanych danych dostępowych.

- **Authentik**: liczba aplikacji, grup i outpostów, ograniczona lista outpostów z typem i liczbą dostawców, bez surowej konfiguracji ani deklarowania sprawności. [API](https://docs.goauthentik.io/developer-docs/api/)
- **NetAlertX**: sześć liczników urządzeń, w tym ulubione i zarchiwizowane, zgodnie z istniejącym wyborem wersji API (PHP lub REST GET /devices/totals). Wersja REST udostępnia też ograniczone listy nowych i niedostępnych urządzeń, domyślnie anonimowe. Bez MAC i IP. [API](https://docs.netalertx.com/API_DEVICES/)
- **Pangolin**: ograniczona strona lokalizacji (stan połączenia, typ, suma ruchu) i zasobów (włączenie, tryb, jawny stan zdrowia jeżeli dostępny, liczba celów). Wymagane zapisane ID organizacji oraz klucz API. Bez adresów, domen, danych celów i sekretów. [API](https://docs.pangolin.net/manage/integration-api)
- **WireGuard Easy**: liczba peerów, włączonych i z niedawnym uzgodnieniem według ustawionego progu (nie jest to gwarancja dostępności), liczniki odebrania/wysłania tylko przy kompletnych danych, ograniczona lista peerów. Obsługa dotychczasowych ustawień v14/v15. [v14](https://github.com/wg-easy/wg-easy/blob/v14/src/lib/WireGuard.js), [v15](https://github.com/wg-easy/wg-easy/tree/v15.1.0/src/server/api/client)
- **UniFi**: nowoczesne lokalne Network Integration API i istniejący klucz API, wyłącznie określona, domyślna lub jedyna lokalizacja. Liczba urządzeń i klientów oraz ograniczona lista zaadaptowanych urządzeń. Starsze API lub sam login nie wystarczą. [API](https://developer.ui.com/network/v10.6.109/getsiteoverviewpage)

Sekcje mają osobne przełączniki, limit listy 1–20. Nazwy wyłączone domyślnie, wymagają jawnego włączenia. Identyfikatory, sekrety i adresy nie trafiają do odpowiedzi. Niedostępne dane nie są szacowane. Brak operacji sterujących. SWAG Dashboard pozostaje kompaktowy (brak dodatkowego zweryfikowanego kontraktu). OpenWrt bez zmian w tej partii.
