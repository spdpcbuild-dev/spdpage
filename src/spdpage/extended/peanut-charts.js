import { peanutFieldById, peanutRawValue } from "./peanut-fields";

export const PEANUT_INTERVAL = 30_000;
export const PEANUT_LIMIT = 120;
export const chartIds = ["ups.load", "input.voltage", "output.voltage", "ups.realpower"];
export const peanutChartCopy = {
  title: [
    "Live UPS charts",
    "Wykresy UPS na żywo",
    "USV-Live-Diagramme",
    "Gráficos SAI en directo",
    "Graphiques onduleur en direct",
    "Grafici UPS in tempo reale",
  ],
  options: [
    "Live charts",
    "Wykresy na żywo",
    "Live-Diagramme",
    "Gráficos en directo",
    "Graphiques en direct",
    "Grafici in tempo reale",
  ],
  hint: [
    "Uses the global chart settings. Actual readings while SPDpage is open, including when the preview is closed; earlier history is unavailable.",
    "Korzysta z globalnych ustawień wykresów. Rzeczywiste odczyty podczas działania SPDpage, także przy zamkniętym podglądzie; wcześniejsza historia jest niedostępna.",
    "Verwendet die globalen Diagrammeinstellungen. Echte Messwerte bei geöffnetem SPDpage, auch bei geschlossener Vorschau; ältere Daten sind nicht verfügbar.",
    "Utiliza los ajustes globales de gráficos. Lecturas reales con SPDpage abierto, incluso con la vista previa cerrada; no hay historial anterior.",
    "Utilise les réglages globaux des graphiques. Mesures réelles lorsque SPDpage est ouvert, même si l’aperçu est fermé ; historique antérieur indisponible.",
    "Usa le impostazioni globali dei grafici. Misure reali con SPDpage aperto, anche ad anteprima chiusa; cronologia precedente non disponibile.",
  ],
  waiting: [
    "Waiting for readings",
    "Oczekiwanie na odczyty",
    "Warte auf Messwerte",
    "Esperando lecturas",
    "En attente de mesures",
    "In attesa di misurazioni",
  ],
};
export function selectedPeanutCharts(value) {
  const values = new Set(
    String(value ?? "")
      .split(",")
      .map((id) => id.trim()),
  );
  return chartIds.filter((id) => values.has(id));
}
export function peanutChartSelection(value, id, checked) {
  const values = new Set(selectedPeanutCharts(value));
  if (checked) values.add(id);
  else values.delete(id);
  return chartIds.filter((id) => values.has(id)).join(",") || "none";
}

export function peanutSample(data, at) {
  if (!data || typeof data !== "object" || data.error || !Number.isFinite(at)) return null;
  const values = Object.fromEntries(
    chartIds.flatMap((id) => {
      const raw = peanutRawValue(data, peanutFieldById[id]);
      if (raw === null || (typeof raw === "string" && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw.trim()))) return [];
      const value = Number(raw);
      return Number.isFinite(value) && (value >= 0 || id === "ups.realpower") ? [[id, value]] : [];
    }),
  );
  return Object.keys(values).length ? { at, values } : null;
}

export function appendPeanutSample(samples, data, at, interval = 0, limit = PEANUT_LIMIT) {
  const sample = peanutSample(data, at);
  if (!sample || (samples.length && (samples.at(-1).at >= at || at - samples.at(-1).at < interval))) return samples;
  return [...samples.slice(-(limit - 1)), sample];
}

// The chart shows only real measurements, with time-proportional x positions and no line across
// missing data or long pauses. Flat series still have a visible scale.
export function peanutChartSeries(samples, id, width = 300, height = 80, interval = PEANUT_INTERVAL) {
  const valid = samples.filter(({ values }) => Number.isFinite(values[id]));
  if (!valid.length) return null;
  const values = valid.map((sample) => sample.values[id]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const first = samples[0].at;
  const last = samples.at(-1).at;
  const duration = Math.max(last - first, interval);
  const top = 5;
  let previous = null;
  const points = [];
  let path = "";
  samples.forEach(({ at, values: reading }) => {
    if (!Number.isFinite(reading[id])) {
      previous = null;
      return;
    }
    const x = 4 + ((at - first) / duration) * (width - 8);
    const y = min === max ? height / 2 : top + ((max - reading[id]) / (max - min)) * (height - top * 2);
    const connect = previous !== null && at - previous <= interval * 2;
    path += `${connect ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)} `;
    points.push({ x, y, at });
    previous = at;
  });
  return { path: path.trim(), points, min, max, first: valid[0].at, last: valid.at(-1).at, value: values.at(-1) };
}
