// Display units for RX/TX only. Internal values are always bits per second.
const displayScales = {
  "bit/s": 1,
  "kbit/s": 1000,
  "Mbit/s": 1_000_000,
  "Gbit/s": 1_000_000_000,
  "B/s": 8,
  "kB/s": 8000,
  "MB/s": 8_000_000,
  "GB/s": 8_000_000_000,
};
export const trafficUnits = ["auto", ...Object.keys(displayScales)];
export const trafficUnit = (value) => (trafficUnits.includes(value) ? value : "auto");
const sourceScales = {
  ...displayScales,
  "bits/s": 1,
  "kilobits/s": 1000,
  "megabits/s": 1_000_000,
  "gigabits/s": 1_000_000_000,
  "bytes/s": 8,
  "kilobytes/s": 8000,
  "megabytes/s": 8_000_000,
  "gigabytes/s": 8_000_000_000,
  "KiB/s": 8192,
  "MiB/s": 8388608,
  "GiB/s": 8589934592,
};
export const trafficBitsScale = (units) => (Object.hasOwn(sourceScales, units) ? sourceScales[units] : null);

export function trafficDisplayUnit(configured, maxBits) {
  const unit = trafficUnit(configured);
  if (unit !== "auto") return unit;
  const max = Number.isFinite(maxBits) ? Math.abs(maxBits) : 0;
  if (max >= 1_000_000_000) return "Gbit/s";
  if (max >= 1_000_000) return "Mbit/s";
  if (max >= 1000) return "kbit/s";
  return "bit/s";
}
export const trafficDisplayValue = (bits, unit) =>
  Number.isFinite(bits) && Object.hasOwn(displayScales, unit) ? bits / displayScales[unit] : null;
