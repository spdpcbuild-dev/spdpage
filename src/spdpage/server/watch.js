// Work that goes on without an open page: once a minute the hosts are read for the charts and notifications,
// and a backup is made when it is due.
import { checkAlerts } from "spdpage/server/alerts";
import { watchHosts } from "spdpage/server/attention";
import { checkBackup } from "spdpage/server/auto-backup";
import { scanDiscovery } from "spdpage/server/discovery";
import { readHosts } from "spdpage/server/hosts";
import { record } from "spdpage/server/metrics";
import { recordDisks, watchHostBreaks } from "spdpage/server/news";
import { shared } from "spdpage/server/shared";
import { checkUpdates } from "spdpage/server/updates";
import { startUptime } from "spdpage/server/uptime";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");
const MINUTE = 60_000;

const attempt = async (name, work) => {
  try {
    return await work();
  } catch (error) {
    logger.error("%s: %s", name, error?.message ?? error);
    return null;
  }
};

export async function round(now = Date.now()) {
  const hosts = await attempt("Reading the hosts", readHosts);
  if (hosts) {
    await attempt("Saving the readings", () => record(hosts, now));
    await attempt("Problems of hosts", () => watchHosts(hosts, now));
    await attempt("Sizes of the disks", () => recordDisks(hosts, now));
    await attempt("Breaks of hosts", () => watchHostBreaks(hosts, now));
    await attempt("Notifications", () => checkAlerts(hosts, now));
  }
  await attempt("Newer versions", () => checkUpdates(now));
  await attempt("Automatic backup", () => checkBackup(now));
  await attempt("Application discovery", () => scanDiscovery(now, { hosts }));
}

export function startWatch() {
  startUptime();
  const watch = shared("watch", () => ({ timer: null, busy: false }));
  if (watch.timer) return;
  const run = async () => {
    if (watch.busy) return;
    watch.busy = true;
    try {
      await round();
    } finally {
      watch.busy = false;
    }
  };
  watch.timer = setInterval(run, MINUTE);
  watch.timer.unref?.();
  setTimeout(run, 5000).unref?.();
}
