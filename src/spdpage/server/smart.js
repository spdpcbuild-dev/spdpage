// Health of the drives themselves (S.M.A.R.T.), from Beszel or Scrutiny. SPDpage cannot ask the drives on its own:
// that would need full rights to the hardware.
const count = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const plain = (name) =>
  String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

// Counters that stay at zero on a healthy drive. The four numbered ones are those Backblaze found to come before
// failures; some makers pack several values into one number, so absurdly large ones are not counted.
const counters = { 5: "reallocated", 187: "uncorrectable", 197: "pending", 198: "offline" };
const named = { mediaerrors: "media", growndefectlist: "defects" };
const believable = (value) => value > 0 && value < 2 ** 32;

export function signsOf(attributes) {
  const list = (Array.isArray(attributes) ? attributes : []).filter(Boolean);
  const byName = Object.fromEntries(list.map((item) => [plain(item.n), count(item.rv)]));
  const signs = list.flatMap((item) => {
    const kind = counters[item.id] ?? (item.id ? undefined : named[plain(item.n)]);
    const value = count(item.rv);
    if (kind && believable(value)) return [{ kind, count: value }];
    if (item.wf && !/^-?$/.test(item.wf)) return [{ kind: "threshold", name: String(item.n) }];
    return [];
  });
  if (byName.criticalwarning > 0) signs.push({ kind: "critical" });
  if (byName.availablesparethreshold > 0 && byName.availablespare <= byName.availablesparethreshold) {
    signs.push({ kind: "spare", count: byName.availablespare });
  }
  if (byName.percentageused >= 90) signs.push({ kind: "worn", count: byName.percentageused });
  return signs;
}

const levels = { FAILED: "fail", WARNING: "warn", PASSED: "ok" };

export function fromBeszel(records) {
  return records
    .map((record) => {
      const signs = signsOf(record.attributes);
      const level = levels[String(record.state).toUpperCase()] ?? "unknown";
      return {
        name: String(record.name ?? "").replace(/^\/dev\//, ""),
        model: String(record.model ?? ""),
        level: level === "ok" && signs.length ? "warn" : level,
        temperature: count(record.temp) || null,
        hours: count(record.hours) || null,
        capacity: count(record.capacity) || null,
        signs,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function fromScrutiny(answer, wantedHost) {
  const wanted = String(wantedHost ?? "").toLowerCase();
  return Object.values(answer?.data?.summary ?? {})
    .filter(({ device }) => device && !device.archived)
    .filter(({ device }) => !wanted || String(device.host_id ?? "").toLowerCase() === wanted)
    .map(({ device, smart }) => {
      // Bit 1: the drive reports a failure itself. Bit 2: Scrutiny expects one from its readings.
      const status = count(device.device_status);
      return {
        name: String(device.device_name ?? "").replace(/^\/dev\//, ""),
        model: String(device.model_name ?? ""),
        level: status & 1 ? "fail" : status & 2 ? "warn" : smart ? "ok" : "unknown",
        temperature: count(smart?.temp) || null,
        hours: count(smart?.power_on_hours) || null,
        capacity: count(device.capacity) || null,
        signs: status & 2 ? [{ kind: "predicted" }] : [],
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
