// The last 24 hours of every host: averages of five minutes, kept in config/spdpage/metrics.json.
import { join } from "path";

import { shared } from "spdpage/server/shared";
import { DATA_DIR, readJson, writeAtomic } from "spdpage/server/store";

const FILE = join(DATA_DIR, "metrics.json");
export const STEP = 5 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const fields = ["cpu", "memory", "temperature"];

const state = () =>
  shared("metrics", () => {
    const saved = readJson(FILE);
    const hosts = saved?.step === STEP && saved.hosts && typeof saved.hosts === "object" ? saved.hosts : {};
    return { hosts, open: null };
  });

const round = (value) => (value === null ? null : Math.round(value * 10) / 10);

function values(host) {
  if (!host.online) return null;
  return {
    cpu: host.cpu ?? null,
    memory: host.memoryTotal > 0 ? (host.memoryUsed / host.memoryTotal) * 100 : null,
    temperature: host.temperature ?? null,
  };
}

function closeSlot(data) {
  const { slot, sums } = data.open;
  Object.entries(sums).forEach(([name, sum]) => {
    const point = [
      slot,
      ...fields.map((field) => (sum[field].count ? round(sum[field].total / sum[field].count) : null)),
    ];
    data.hosts[name] = [...(data.hosts[name] ?? []), point];
  });
  Object.entries(data.hosts).forEach(([name, points]) => {
    data.hosts[name] = points.filter(([time]) => time > slot - DAY);
    if (!data.hosts[name].length) delete data.hosts[name];
  });
}

export function record(hosts, now = Date.now()) {
  const data = state();
  const slot = Math.floor(now / STEP) * STEP;
  if (data.open && data.open.slot !== slot) {
    closeSlot(data);
    data.open = null;
    writeAtomic(FILE, JSON.stringify({ step: STEP, hosts: data.hosts }));
  }
  data.open ??= { slot, sums: {} };
  hosts.forEach((host) => {
    data.open.sums[host.name] ??= Object.fromEntries(fields.map((field) => [field, { total: 0, count: 0 }]));
    const reading = values(host);
    fields.forEach((field) => {
      const value = reading?.[field] ?? null;
      if (!Number.isFinite(value)) return;
      data.open.sums[host.name][field].total += value;
      data.open.sums[host.name][field].count += 1;
    });
  });
}

export function history(name) {
  const points = state().hosts[name] ?? [];
  return { step: STEP, points };
}
