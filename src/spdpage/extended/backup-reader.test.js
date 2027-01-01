import { beforeEach, expect, it, vi } from "vitest";
import { forget } from "./ask";
import { backupReaders } from "./backup-reader";

const { askLocal, getStatus, getUsage } = vi.hoisted(() => ({
  askLocal: vi.fn(),
  getStatus: vi.fn(),
  getUsage: vi.fn(),
}));
vi.mock("spdpage/gaming/local", async (load) => ({ ...(await load()), askLocal }));
vi.mock("urbackup-server-api", () => ({
  UrbackupServer: class {
    getStatus(...args) {
      return getStatus(...args);
    }
    getUsage() {
      return getUsage();
    }
  },
}));
const response = (value, status = 200) => ({ status, body: Buffer.from(JSON.stringify(value)), headers: {} });
const widget = { url: "https://backup.local", username: "reader", password: "secret" };
beforeEach(() => {
  forget();
  askLocal.mockReset();
  getStatus.mockReset();
  getUsage.mockReset();
});

it("uses the verified modern Backrest read-only RPC when the older endpoint is unavailable", async () => {
  askLocal.mockImplementation(async (url) =>
    url.includes("v1.BackrestUI") ? response({ planSummaries: [] }) : response({}, 404),
  );
  expect(await backupReaders.backrest.read({ ...widget, type: "backrest" })).toEqual({
    jobs: [],
    stores: [],
    history: [],
  });
  expect(askLocal).toHaveBeenLastCalledWith(
    "https://backup.local/v1.BackrestUI/GetSummaryDashboard",
    expect.objectContaining({
      method: "POST",
      body: "{}",
      headers: expect.objectContaining({ Authorization: "Basic cmVhZGVyOnNlY3JldA==" }),
    }),
  );
  expect(askLocal).toHaveBeenCalledTimes(2);
});
it("Duplicati sends credentials only to authentication and reads fixed GET endpoints", async () => {
  askLocal.mockImplementation(async (url) => {
    if (url.endsWith("auth/login")) return response({ AccessToken: "access" });
    if (url.endsWith("progressstate")) return response({}, 404);
    return response(url.endsWith("serverstate") ? {} : []);
  });
  const result = await backupReaders.duplicati.read({ ...widget, type: "duplicati" });
  expect(result).toEqual({ jobs: [] });
  expect(askLocal.mock.calls.map(([url]) => url)).toEqual([
    "https://backup.local/api/v1/auth/login",
    "https://backup.local/api/v1/backups",
    "https://backup.local/api/v1/notifications",
    "https://backup.local/api/v1/serverstate",
    "https://backup.local/api/v1/progressstate",
  ]);
  for (const [, options] of askLocal.mock.calls.slice(1)) {
    expect(options.method).toBeUndefined();
    expect(options.headers.Authorization).toBe("Bearer access");
  }
  expect(JSON.stringify(result)).not.toContain("access");
});
it("Kopia caches independently for credentials and source filters", async () => {
  askLocal.mockResolvedValue(response({ sources: [] }));
  await backupReaders.kopia.read({ ...widget, type: "kopia" });
  await backupReaders.kopia.read({ ...widget, type: "kopia" });
  await backupReaders.kopia.read({ ...widget, type: "kopia", password: "different" });
  await backupReaders.kopia.read({ ...widget, type: "kopia", snapshotPath: "/selected" });
  expect(askLocal).toHaveBeenCalledTimes(3);
  expect(askLocal.mock.calls.every(([url]) => url === "https://backup.local/api/v1/sources")).toBe(true);
});
it("UrBackup may show clients even when storage permission is missing", async () => {
  getStatus.mockResolvedValue([{ name: "pc1", file_ok: false }]);
  getUsage.mockRejectedValue(new Error("not allowed"));
  expect(await backupReaders.urbackup.read({ ...widget, type: "urbackup" })).toMatchObject({
    clients: [{ name: "pc1", stored: null }],
  });
  expect(getStatus).toHaveBeenCalledWith({ includeRemoved: false });
});
it("PBS uses the saved datastore as encoded server-side task filter and does not request mutation endpoints", async () => {
  askLocal.mockResolvedValue(response({ data: [] }));
  await backupReaders.proxmoxbackupserver.read({ ...widget, type: "proxmoxbackupserver", datastore: "selected-store" });
  expect(askLocal.mock.calls.map(([url]) => url)).toEqual([
    "https://backup.local/api2/json/status/datastore-usage",
    "https://backup.local/api2/json/nodes/localhost/tasks?limit=100&errors=false&store=selected-store",
  ]);
  for (const [, options] of askLocal.mock.calls) {
    expect(options.method).toBeUndefined();
    expect(options.headers.Authorization).toBe("PBSAPIToken=reader:secret");
  }
});
