[English](storage-details.md) | **Polski** · [Wszystkie dodane widżety](README.pl.md)

# Urządzenia magazynujące — widok rozszerzony

Z listy trybów wybierz **Rozszerzony**, zapisz, a następnie użyj ustawień dodatkowych, aby niezależnie włączać wykresy. Tryb standardowy zachowuje dotychczasowe kafelki i podgląd. W trybie rozszerzonym dane są bezpośrednio na panelu, bez okna podglądu.

| Widżet | Rozszerzone odczyty | Zakres |
|---|---|---|
| Synology DiskStation | Rzeczywiste obciążenie CPU i RAM, wolna przestrzeń wskazanego wolumenu i czas pracy | Istniejące odpowiedzi DSM systemu/magazynu/obciążenia |
| QNAP | Obciążenie CPU i RAM, temperatura systemu, zajętość wszystkich lub wskazanego wolumenu | Istniejące odpowiedzi statusu QTS |
| OpenMediaVault | Liczniki stanu usług, liczby wyników SMART albo aktywnych i wszystkich pobrań, zależnie od wybranej metody RPC | Wyłącznie dotychczasowa odpowiedź RPC, bez dodatkowych poleceń lub RPC administracyjnego |
| UniFi Drive | Pojemność zajęta, wolna i całkowita zgłoszonych pul | Istniejący endpoint storage |
| TrueNAS | Obciążenie, czas pracy, aktywne alarmy; dodatkowo wybieralne dyski, modele, typy i pojemności | Oficjalne [disk.query](https://api.truenas.com/v25.10.0/api_methods_disk.query.html) dla widżetu w wersji 2 (JSON-RPC); wykresy z istniejących danych w obu wersjach |

Wykresy zapisują wyłącznie rzeczywiste wartości liczbowe obserwowane podczas otwarcia panelu. Nie odtwarzają wcześniejszej historii ani nie podstawiają zer w miejscu brakujących odczytów. W zamkniętych integracjach nie dodano niepotwierdzonych endpointów. W QNAP zajętość puli i wolumenu to alternatywy; wybierz wykres zgodny z konfiguracją.

TrueNAS korzysta z istniejących danych uwierzytelniających i uprawnień. Zapytanie o dyski w wersji 2 jest tylko do odczytu i udostępnia bezpieczne metadane sprzętu: bez numerów seryjnych, identyfikatorów, ścieżek, haseł szyfrowania, surowej odpowiedzi lub przycisków operacji dyskowych. Lista korzysta ze wspólnego wielokrotnego wyboru, limitu pozycji i przełączników pól. Wersja 1 zachowuje dotychczasowe odczyty i wykresy, ale nie odpytuje nowej metody. Dotychczasowe opcje wyświetlania pul nie zmieniają się.

Status i SMART OpenMediaVault korzystają z zapisanej metody RPC; zobacz [dokumentację usług i SMART](https://github.com/openmediavault/openmediavault-docs/blob/master/features.rst). Liczniki są dostępne tylko wtedy, gdy odpowiedź zawiera wymagane wartości stanu.

Przykład opcjonalny dla TrueNAS:

```yaml
extended: true
metricHistory: truenas.load,truenas.alerts
serverDetails: model,type,capacity
serverSelection: sda,sdb
serverLimit: 10
```
