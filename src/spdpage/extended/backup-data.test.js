import { describe, expect, it } from "vitest";

import { backrestData, duplicatiData, kopiaData, pbsData, urbackupData } from "./backup-data";
import { backupCount, backupEnabled, backupLabel, backupOptions, backupTypes } from "./backup-settings";

describe("Read-only backup details", () => {
  it("Backrest preserves real recent results and strips raw paths", () => {
    const result = backrestData({
      configPath: "/secret",
      planSummaries: [
        {
          id: "plan",
          nextBackupTimeMs: "1800000000000",
          backupsSuccessLast30days: "5",
          recentBackups: {
            timestampMs: ["1700000000000", "1699999999000"],
            status: ["STATUS_SUCCESS", "STATUS_ERROR"],
            bytesAdded: ["0", "10"],
            durationMs: ["2000", "3000"],
          },
        },
      ],
      repoSummaries: [{ id: "/secret" }],
    });
    expect(result.jobs[0]).toMatchObject({
      name: "plan",
      success: 5,
      state: "success",
      next: "2027-01-15T08:00:00.000Z",
    });
    expect(result.history).toMatchObject([
      { state: "success", added: 0, duration: 2000 },
      { state: "error", added: 10 },
    ]);
    expect(JSON.stringify(result)).not.toContain("/secret");
  });
  it("Duplicati separates current notifications from real running state and omits credentials", () => {
    const jobs = [
      {
        Backup: {
          ID: "1",
          Name: "Backup",
          TargetURL: "s3://secret",
          Metadata: { LastBackupFinished: "20261231T235959Z", TargetFilesSize: "0" },
        },
      },
    ];
    const notifications = [
      { BackupID: "1", Type: "Warning", Message: "secret" },
      { BackupID: "2", Type: "Error" },
    ];
    const result = duplicatiData(jobs, notifications, { BackupID: "1" }, { ActiveTask: true });
    expect(result.jobs[0]).toMatchObject({
      state: "running",
      warning: 1,
      error: 0,
      stored: 0,
      last: "2026-12-31T23:59:59.000Z",
    });
    expect(duplicatiData(jobs, notifications, { BackupID: "1" }, {}).jobs[0].state).toBeNull();
    expect(JSON.stringify(result)).not.toContain("secret");
  });
  it("Kopia respects source filters, doesn't expose raw source paths and distinguishes current vs last state", () => {
    const data = {
      sources: [
        {
          source: { host: "a", path: "/secret" },
          status: "UPLOADING",
          lastSnapshot: { stats: { errorCount: 0, totalSize: 12 }, startTime: "2026-12-31T00:00:00Z" },
        },
        { source: { host: "b", path: "/other" } },
      ],
    };
    const result = kopiaData(data, { snapshotHost: "a", snapshotPath: "/secret" });
    expect(result.clients).toMatchObject([{ name: "a", state: "running", lastState: "success", snapshotSize: 12 }]);
    expect(JSON.stringify(result)).not.toMatch(/secret|other/);
    expect(kopiaData(data, { snapshotHost: "b" }).clients[0].snapshotSize).toBeNull();
  });
  it("UrBackup observes configured recency and per-client storage without false sizes", () => {
    const now = 1700000000000;
    const clients = [
      { name: "pc1", lastbackup: 1699999900, file_ok: true, image_disabled: true, online: false },
      { name: "pc2", lastbackup: 1600000000, file_ok: true, image_disabled: true },
    ];
    const result = urbackupData(clients, [{ name: "pc1", used: 0 }], 3, now);
    expect(result.clients).toMatchObject([
      { name: "pc1", state: "success", stored: 0, online: false },
      { name: "pc2", state: "stale", stored: null },
    ]);
  });
  it("PBS respects datastore filter, strips task identifiers and does not invent disk usage", () => {
    const data = pbsData(
      {
        data: [
          { store: "a", used: 0, total: 100 },
          { store: "b", used: 20, total: 100 },
        ],
      },
      {
        data: [
          {
            worker_type: "backup",
            worker_id: "a:private",
            user: "secret",
            upid: "secret",
            starttime: 1700000000,
            endtime: 1700000001,
            status: "OK",
          },
        ],
      },
      { datastore: "a" },
    );
    expect(data.stores).toMatchObject([{ name: "a", stored: 0, total: 100 }]);
    expect(data.history).toMatchObject([{ name: "backup", state: "success" }]);
    expect(JSON.stringify(data)).not.toMatch(/secret|private/);
  });
  it("has bounded configurable count and localized options without HBM scope expansion", () => {
    expect(backupTypes).not.toContain("hbm");
    expect(backupCount({})).toBe(5);
    expect(backupCount({ showCount: 11 })).toBe(10);
    expect(backupCount({ showCount: 1 })).toBe(1);
    expect(backupEnabled({ backupSizes: false }, "backupSizes")).toBe(false);
    for (const key of backupOptions)
      for (const language of ["en", "pl", "de", "es", "fr", "it"]) expect(backupLabel(key, language)).not.toBe(key);
  });
});
