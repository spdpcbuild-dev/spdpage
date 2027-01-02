import { UrbackupServer } from "urbackup-server-api";

import { json, keep } from "./ask";
import { backrestData, duplicatiData, kopiaData, pbsData, urbackupData } from "./backup-data";

import { mark, ReaderError } from "spdpage/gaming/reader";

const basic = ({ username, password }) =>
  username && password ? { Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}` } : {};
const cached = (widget, work) =>
  keep(
    widget,
    `backup:${mark(JSON.stringify([widget.type, widget.username, widget.password, widget.datastore, widget.snapshotPath, widget.snapshotHost, widget.maxDays]))}`,
    60000,
    work,
  );
const read = (work) => ({
  read: (widget) =>
    cached(widget, async () => {
      try {
        return await work(widget);
      } catch (error) {
        if (error instanceof ReaderError) throw error;
        throw new ReaderError("down");
      }
    }),
});

export const backupReaders = {
  backrest: read(async (widget) => {
    const headers = basic(widget);
    // Connect RPC uses POST for this read-only summary, not an operation-starting RPC.
    const result = await json(widget, "/v1.Backrest/GetSummaryDashboard", { headers, body: {} }).catch((error) => {
      if (error.reason !== "missing") throw error;
      return json(widget, "/v1.BackrestUI/GetSummaryDashboard", { headers, body: {} });
    });
    if (!Array.isArray(result.planSummaries)) throw new ReaderError("missing");
    return backrestData(result);
  }),
  duplicati: read(async (widget) => {
    const auth = await json(widget, "/api/v1/auth/login", {
      body: { Password: String(widget.password), RememberMe: false },
    });
    if (!auth.AccessToken) throw new ReaderError("key");
    const headers = { Authorization: `Bearer ${auth.AccessToken}` };
    const get = (path) => json(widget, `/api/v1/${path}`, { headers });
    const [backups, notifications, serverstate, progress] = await Promise.all([
      get("backups"),
      get("notifications"),
      get("serverstate"),
      get("progressstate").catch((error) => {
        if (error.reason === "missing") return null;
        throw error;
      }),
    ]);
    if (!Array.isArray(backups) || !Array.isArray(notifications)) throw new ReaderError("missing");
    return duplicatiData(backups, notifications, progress, serverstate);
  }),
  kopia: read(async (widget) => {
    const data = await json(widget, "/api/v1/sources", { headers: basic(widget) });
    if (!Array.isArray(data.sources)) throw new ReaderError("missing");
    return kopiaData(data, widget);
  }),
  urbackup: read(async (widget) => {
    const server = new UrbackupServer({ url: widget.url, username: widget.username, password: widget.password });
    const clients = await server.getStatus({ includeRemoved: false });
    const usage = await server.getUsage().catch(() => null);
    return urbackupData(clients, usage, widget.maxDays);
  }),
  proxmoxbackupserver: read(async (widget) => {
    const headers = { Authorization: `PBSAPIToken=${widget.username}:${widget.password}` };
    const [stores, tasks] = await Promise.all([
      json(widget, "/api2/json/status/datastore-usage", { headers }).catch(() => null),
      json(
        widget,
        `/api2/json/nodes/localhost/tasks?limit=100&errors=false${widget.datastore ? `&store=${encodeURIComponent(widget.datastore)}` : ""}`,
        { headers },
      ).catch(() => null),
    ]);
    if (!Array.isArray(stores?.data) && !Array.isArray(tasks?.data)) throw new ReaderError("down");
    const result = pbsData(stores, tasks, widget);
    const unavailable = [];
    if (!Array.isArray(stores?.data)) {
      delete result.stores;
      unavailable.push("stores");
    }
    if (!Array.isArray(tasks?.data)) {
      delete result.history;
      unavailable.push("history");
    }
    if (unavailable.length) result.unavailable = unavailable;
    return result;
  }),
};
