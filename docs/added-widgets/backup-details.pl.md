[English](backup-details.md) | **Polski** · [Wszystkie dodane widżety](README.pl.md)

# Widżety kopii zapasowych — widok rozszerzony

Podstawowe liczniki pozostają bez zmian. W edytorze SPDpage włącz **Widok rozszerzony** dla Backrest, Duplicati, Kopia, UrBackup lub Proxmox Backup Server. Wybierz 1–10 wierszy (domyślnie 5); niezależnie włączaj i wyłączaj listy zadań/klientów, listy magazynów, historię operacji (jeśli dostępna), rozmiary, daty, statusy i liczniki. Domyślnie wszystkie przełączniki są włączone. Szczegóły są odświeżane co minutę.

| Widżet | Szczegóły | Źródło tylko do odczytu |
|---|---|---|
| Backrest | Plany i repozytoria, wyniki, czas i rozmiar ostatnich operacji, liczba sukcesów/ostrzeżeń/błędów oraz ilość dodanych danych z 30 dni, rozmiar chronionych danych, migawki, termin kolejnej kopii jeśli dostępny | [Protobuf panelu](https://github.com/garethgeorge/backrest/blob/main/proto/v1/uiservice.proto) — `GetSummaryDashboard` (Connect JSON RPC używa POST, ale tylko odczytuje dane) |
| Duplicati | Zadania, ostatnie pomyślne zakończenie, czas harmonogramu, rozmiar danych docelowych, aktualna kopia i liczba zachowanych powiadomień o ostrzeżeniach/błędach. Nie jest to pełna historia wyników. | [Backups, notifications, server state, progress state](https://github.com/duplicati/duplicati/tree/master/Duplicati/WebserverCore/Endpoints/V1) |
| Kopia | Źródła ograniczone do zapisanych filtrów hosta/ścieżki; nazwa hosta i numer źródła (bez ścieżki), stan pracy, wynik/czas/logiczny rozmiar/liczba plików i błędy ostatniej migawki, następna migawka | [SourceStatus](https://github.com/kopia/kopia/blob/master/internal/serverapi/serverapi.go) — `/api/v1/sources` |
| UrBackup | Dostępność klienta, ostatnie kopie plików/obrazów, stan wg ustawionego progu `maxDays`, zajęte miejsce per klient (jeżeli dostępne) | [Implementacja statusu](https://github.com/uroni/urbackup_backend/blob/dev/urbackupserver/serverinterface/status.cpp) — zapytania o status i użycie przez istniejącą bibliotekę UrBackup |
| Proxmox Backup Server | Zajętość magazynów i ostatnie typy zadań, czas oraz status, ograniczone do wybranego magazynu i dotychczasowych uprawnień tokena; bez surowych identyfikatorów i nazw użytkowników | [Zajętość magazynów](https://github.com/proxmox/proxmox-backup/blob/master/src/api2/status.rs), [lista zadań](https://github.com/proxmox/proxmox-backup/blob/master/src/api2/node/tasks.rs) |
| HBM | Wszystkie siedem liczników można niezależnie wybrać w widoku podstawowym oraz jako opcjonalne wykresy obserwacji bieżącej sesji. Dotychczasowy token Homepage celowo nie daje dostępu do nazw zadań i maszyn, historii per zadanie ani plików. Bez dodatkowych zapytań API i bez wymyślonej historii kopii. | [Integracja HBM o ograniczonym zakresie](hbm.pl.md) |

Brakujące lub nieznane wartości nie są zastępowane fałszywymi zerami. Dane logowania pozostają po stronie serwera. Nie dodano akcji administracyjnych, uruchamiania kopii, odtwarzania, usuwania ani modyfikacji harmonogramów. Nie poszerzaj uprawnień jedynie na potrzeby panelu.

Opcjonalne YAML widżetu:

```yaml
extended: true
showCount: 5
backupJobs: true
backupStores: true
backupHistory: true
backupSizes: true
backupDates: true
backupStatus: true
```
