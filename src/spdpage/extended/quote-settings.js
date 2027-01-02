// Display-only details from the already configured quote endpoints. No new query parameters.
export const quoteFields = {
  coinmarketcap: {
    hour: "percent_change_1h",
    day: "percent_change_24h",
    week: "percent_change_7d",
    month: "percent_change_30d",
  },
  stocks: {
    open: "o",
    high: "h",
    low: "l",
    previous: "pc",
    change: "d",
  },
};

export const hasQuoteDetails = (type) => Object.hasOwn(quoteFields, type);

const labels = {
  heading: [
    "Quote details",
    "Szczegóły notowania",
    "Kursdetails",
    "Detalles de cotización",
    "Détails de cotation",
    "Dettagli della quotazione",
  ],
  hint: [
    "Display additional values from the existing quote. No extra API calls or historical data.",
    "Pokaż dodatkowe wartości z istniejącego notowania. Bez dodatkowych zapytań API ani danych historycznych.",
    "Weitere Werte des vorhandenen Kurses anzeigen. Keine zusätzlichen API-Abfragen oder historischen Daten.",
    "Muestra valores adicionales de la cotización existente. Sin consultas API adicionales ni datos históricos.",
    "Afficher les valeurs supplémentaires de la cotation existante. Aucune requête API ni donnée historique supplémentaire.",
    "Mostra valori aggiuntivi della quotazione esistente. Nessuna chiamata API o dato storico aggiuntivo.",
  ],
  hour: ["1 hour", "1 godzina", "1 Stunde", "1 hora", "1 heure", "1 ora"],
  day: ["24 hours", "24 godziny", "24 Stunden", "24 horas", "24 heures", "24 ore"],
  week: ["7 days", "7 dni", "7 Tage", "7 días", "7 jours", "7 giorni"],
  month: ["30 days", "30 dni", "30 Tage", "30 días", "30 jours", "30 giorni"],
  open: ["Day open", "Otwarcie dnia", "Tageseröffnung", "Apertura diaria", "Ouverture du jour", "Apertura giornaliera"],
  high: ["Day high", "Maksimum dnia", "Tageshoch", "Máximo diario", "Plus haut du jour", "Massimo giornaliero"],
  low: ["Day low", "Minimum dnia", "Tagestief", "Mínimo diario", "Plus bas du jour", "Minimo giornaliero"],
  previous: [
    "Previous close",
    "Poprzednie zamknięcie",
    "Vorheriger Schlusskurs",
    "Cierre anterior",
    "Clôture précédente",
    "Chiusura precedente",
  ],
  change: [
    "Daily change",
    "Zmiana dzienna",
    "Tagesänderung",
    "Variación diaria",
    "Variation journalière",
    "Variazione giornaliera",
  ],
};
const languages = ["en", "pl", "de", "es", "fr", "it"];
export function quoteLabel(id, language) {
  return labels[id]?.[Math.max(0, languages.indexOf(language))] ?? id;
}

export function quoteSelected(type, option) {
  const available = Object.keys(quoteFields[type] ?? {});
  if (typeof option !== "string" || option === "") return available;
  return available.filter((id) => option.split(",").includes(id));
}

export function quoteChange(type, option, id, enabled) {
  const selected = new Set(quoteSelected(type, option));
  if (enabled) selected.add(id);
  else selected.delete(id);
  return (
    Object.keys(quoteFields[type] ?? {})
      .filter((key) => selected.has(key))
      .join(",") || "none"
  );
}

export function quoteValue(type, id, data) {
  const field = quoteFields[type]?.[id];
  const value = field ? data?.[field] : null;
  if (!Number.isFinite(value)) return null;
  // Finnhub uses zero-valued quote placeholders for unavailable prices. A change of zero is valid.
  if (type === "stocks" && id !== "change" && value <= 0) return null;
  return value;
}
