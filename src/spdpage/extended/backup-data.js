import { DateTime } from "luxon";

const list = (value) => (Array.isArray(value) ? value : []);
const number = (value) =>
  value === undefined || value === null || value === "" || !Number.isFinite(Number(value)) || Number(value) < 0
    ? null
    : Number(value);
const date = (value) => {
  const d = new Date(value ?? NaN);
  return Number.isFinite(d.getTime()) && d.getTime() > 0 ? d.toISOString() : null;
};
const epoch = (value, factor = 1000) => date(Number(value) * factor);
const label = (value) => (typeof value === "string" && !/[\\/]/.test(value) ? value.slice(0, 100) : null);
const status = (value) =>
  ({
    STATUS_SUCCESS: "success",
    STATUS_WARNING: "warning",
    STATUS_ERROR: "error",
    STATUS_INPROGRESS: "running",
    STATUS_PENDING: "pending",
    STATUS_SYSTEM_CANCELLED: "canceled",
    STATUS_USER_CANCELLED: "canceled",
    1: "pending",
    2: "running",
    3: "success",
    4: "error",
    5: "canceled",
    6: "canceled",
    7: "warning",
  })[value] ?? "unknown";
const recent = (items) => items.sort((a, b) => String(b.last ?? "").localeCompare(String(a.last ?? ""))).slice(0, 10);

export function backrestData(data) {
  const plans = list(data.planSummaries);
  const stores = list(data.repoSummaries);
  const summary = (item, i) => ({
    id: i,
    name: label(item.id),
    state: item.recentBackups?.status?.length ? status(item.recentBackups.status[0]) : null,
    last: epoch(item.recentBackups?.timestampMs?.[0], 1),
    next: epoch(item.nextBackupTimeMs, 1),
    success: number(item.backupsSuccessLast30days),
    warning: number(item.backupsWarningLast30days),
    error: number(item.backupsFailed30days),
    snapshots: number(item.totalSnapshots),
    countScope: "period30",
    added: number(item.bytesAddedLast30days),
    protected: number(item.protectedBytes),
  });
  return {
    jobs: plans.map(summary).slice(0, 10),
    stores: stores.map(summary).slice(0, 10),
    history: recent(
      plans.flatMap((plan, i) =>
        list(plan.recentBackups?.timestampMs).map((when, n) => ({
          id: `${i}-${n}`,
          name: label(plan.id),
          last: epoch(when, 1),
          state: status(plan.recentBackups.status?.[n]),
          added: number(plan.recentBackups.bytesAdded?.[n]),
          duration: number(plan.recentBackups.durationMs?.[n]),
        })),
      ),
    ),
  };
}

export function duplicatiData(backups, notifications, progress, serverstate) {
  return {
    jobs: list(backups)
      .map(({ Backup: backup, Schedule: schedule }, i) => {
        const metadata = backup?.Metadata ?? {};
        const notices = list(notifications).filter(
          (item) => item.BackupID != null && String(item.BackupID) === String(backup?.ID),
        );
        const last = DateTime.fromFormat(metadata.LastBackupFinished ?? "", "yyyyMMdd'T'HHmmss'Z'", { zone: "utc" });
        return {
          id: i,
          name: label(backup?.Name),
          state:
            serverstate?.ActiveTask && progress?.BackupID != null && String(progress.BackupID) === String(backup?.ID)
              ? "running"
              : null,
          last: last.isValid ? last.toISO() : null,
          next: date(schedule?.Time),
          stored: number(metadata.TargetFilesSize),
          countScope: "notifications",
          warning: notices.filter((item) => item.Type === "Warning").length,
          error: notices.filter((item) => item.Type === "Error").length,
        };
      })
      .slice(0, 10),
  };
}

export function kopiaData(data, widget) {
  return {
    clients: list(data.sources)
      .filter(
        (item) =>
          (!widget.snapshotHost || item.source?.host === widget.snapshotHost) &&
          (!widget.snapshotPath || item.source?.path === widget.snapshotPath),
      )
      .map((item, i) => {
        const stats = item.lastSnapshot?.stats;
        return {
          id: i,
          name: label(item.source?.host),
          ordinal: i + 1,
          state:
            {
              UPLOADING: "running",
              PENDING: "pending",
              FAILED: "error",
              PAUSED: "paused",
              INITIALIZING: "pending",
              STOPPED: "stopped",
              REMOTE: "remote",
              IDLE: "idle",
            }[item.status] ?? null,
          lastState:
            number(stats?.errorCount) > 0
              ? "error"
              : number(stats?.errorCount) === 0 && item.lastSnapshot
                ? "success"
                : null,
          last: date(item.lastSnapshot?.startTime),
          next: date(item.nextSnapshotTime),
          snapshotSize: number(stats?.totalSize),
          files: number(stats?.fileCount),
          error: number(stats?.errorCount),
        };
      })
      .slice(0, 10),
  };
}

export function urbackupData(clients, usage, maxDays, now = Date.now()) {
  const days = Number(maxDays) > 0 ? Number(maxDays) : 3;
  const cutoff = now - days * 86400000;
  return {
    clients: list(clients)
      .map((client, i) => {
        const imageEnabled = !client.image_not_supported && !client.image_disabled;
        const valid =
          Number(client.lastbackup) * 1000 >= cutoff &&
          (!imageEnabled || Number(client.lastbackup_image) * 1000 >= cutoff);
        return {
          id: i,
          name: label(client.name),
          online: typeof client.online === "boolean" ? client.online : null,
          state: valid ? (client.file_ok && (!imageEnabled || client.image_ok) ? "success" : "error") : "stale",
          file: epoch(client.lastbackup),
          image: imageEnabled ? epoch(client.lastbackup_image) : null,
          stored: number(list(usage).find((entry) => entry.name === client.name)?.used),
        };
      })
      .slice(0, 10),
  };
}

export function pbsData(stores, tasks, widget) {
  return {
    stores: list(stores?.data)
      .filter((item) => !widget.datastore || item.store === widget.datastore)
      .map((item, i) => ({
        id: i,
        name: label(item.store),
        stored: number(item.used),
        total: number(item.total),
        state: item.error ? "error" : null,
      }))
      .slice(0, 10),
    // PBS's server task list respects token ACL. Do not include an ambiguous task in a datastore-scoped view.
    history: recent(
      list(tasks?.data).map((task, i) => ({
        id: i,
        name: label(task.worker_type),
        last: epoch(task.starttime),
        state: !task.endtime
          ? "running"
          : task.status === "OK"
            ? "success"
            : task.status?.startsWith("WARNINGS")
              ? "warning"
              : task.status
                ? "error"
                : "unknown",
      })),
    ),
  };
}
