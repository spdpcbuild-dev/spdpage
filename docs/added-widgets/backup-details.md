**English** | [Polski](backup-details.pl.md) · [All added widgets](README.md)

# Backup widgets — extended view

The existing compact metrics are unchanged. In the SPDpage editor, enable **Extended view** for Backrest, Duplicati, Kopia, UrBackup or Proxmox Backup Server. Select 1–10 rows (default 5), and individually enable or disable job/client lists, store lists, recent operations (where supported), sizes, dates, status and counts. All switches default to on. The details are refreshed every minute.

| Widget | Details | Read-only upstream source |
|---|---|---|
| Backrest | Plans and repositories, recent operation timestamps/results/duration/bytes, 30-day successes/warnings/failures and bytes added, protected bytes, snapshots, next scheduled backup when provided | [Dashboard summary protobuf](https://github.com/garethgeorge/backrest/blob/main/proto/v1/uiservice.proto) — `GetSummaryDashboard` (Connect JSON RPC uses POST, but only reads) |
| Duplicati | Jobs, last successful completion, scheduled time, target bytes, current backup and counts of currently retained warning/error notifications. These notifications are not a full historical outcome count. | [Backups, notifications, server state, progress state](https://github.com/duplicati/duplicati/tree/master/Duplicati/WebserverCore/Endpoints/V1) |
| Kopia | Configured sources limited to saved host/path filters; source host and ordinal (no filesystem path), runtime state, last snapshot result/time/logical size/file count/errors and next snapshot | [SourceStatus](https://github.com/kopia/kopia/blob/master/internal/serverapi/serverapi.go) — `/api/v1/sources` |
| UrBackup | Client online state, recent file/image backups, status based on the configured `maxDays` threshold, per-client storage use when permitted | [Server status implementation](https://github.com/uroni/urbackup_backend/blob/dev/urbackupserver/serverinterface/status.cpp) — status and usage requests via existing UrBackup API client |
| Proxmox Backup Server | Datastore usage and recent task types, timestamps and status, restricted by the configured datastore and token's existing permissions; raw worker identifiers and usernames are not returned | [Datastore usage](https://github.com/proxmox/proxmox-backup/blob/master/src/api2/status.rs), [task list](https://github.com/proxmox/proxmox-backup/blob/master/src/api2/node/tasks.rs) |
| HBM | All seven counters are independently selectable in compact mode and as optional current-session observation charts. Its existing Homepage token deliberately cannot retrieve job names, per-job history, files or machine names. No extra API request or invented backup history. | [HBM scoped integration](hbm.md) |

Unknown or missing upstream readings are omitted rather than replaced with false zero values. All providers use the already saved widget credentials, server-side. No administrative action, backup, restore, delete, or schedule changes are offered. Do not grant wider permissions merely for the dashboard.

Optional widget YAML:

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
