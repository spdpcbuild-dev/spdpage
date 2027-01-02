[English](server-monitoring.md) | **Polski**

# Rozszerzone widgety monitoringu

Widoki tylko do odczytu zachowują oryginalny kompaktowy widget i udostępniają osobne przełączniki parametrów. Opcjonalna lista nazw/ID zawiera dokładne dopasowania rozdzielone przecinkiem; limit to 1–100 pozycji (domyślnie 20). Pusta lista oznacza wszystkie pozycje. Widgety nie zmieniają monitorowanej infrastruktury.

| Widget                 | Dane rozszerzone                                                                                                                                         | Dane źródłowe API tylko do odczytu                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Checkmk                | Listy hostów i usług, stan, wynik i czas kontroli; niezależny wybór każdej listy                                                                         | `GET domain-types/host/collections/all` i `GET domain-types/service/collections/all`, kolumny monitoringu |
| Beszel                 | Systemy, stan, CPU, pamięć, dysk, sieć, temperatura, obciążenie, GPU, czas pracy, usługi, aktualizacje, bateria, wersja agenta i czas aktualizacji       | `GET /api/collections/systems/records`, dotychczasowe uprawnienia/ID systemu                              |
| Scrutiny               | Aktywne dyski, stan SMART/Scrutiny, host, model, pojemność, firmware, protokół, temperatura, godziny pracy, data odczytu i zwrócona historia temperatury | `GET /api/summary`                                                                                        |
| [NetMap](netmap.pl.md) | Urządzenia, kondycja, dostępność, opóźnienie i ostatnie zwrócone pomiary                                                                                 | `GET /api/v1/monitoring/devices`                                                                          |

Parametry opcjonalne są pokazywane wyłącznie, gdy zwraca je API. Stan Scrutiny pokazuje surowy stan dysku (błąd SMART i/lub Scrutiny), a kompaktowy licznik nadal respektuje ustawiony próg. Widget nie odpyta dodatkowo historii dysków i nie wykonuje operacji zmieniających stan. Endpoint Beszel dostarcza ostatni odczyt systemu, a nie historię pomiarów.

Dla zapisanego widgetu edytor udostępnia listę wielokrotnego wyboru z API; pozostaje możliwość ręcznego wpisania ID lub nazw. Źródła: [Checkmk REST API](https://docs.checkmk.com/rest-api/latest/v1.html), [Beszel](https://github.com/henrygd/beszel), [Scrutiny](https://github.com/AnalogJ/scrutiny), [NetMap](https://github.com/xoriin/NetMap).
