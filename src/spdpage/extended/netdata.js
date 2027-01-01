// Configuration and presentation helpers shared by browser and server.
export const localNode = "@local";
export const defaultNetdataFields = ["warnings", "criticals", "cpu", "ram"];
export const netdataPeriod = (value) =>
  [60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 900, 3600, 21600, 86400, 604800].includes(Number(value))
    ? Number(value)
    : 3600;
export function compactNetdataFields(value) {
  return parseSelection(value, defaultNetdataFields).map((field) => field.replace(/^netdata\./, ""));
}
export const chartPageSize = 4;
export const catalogPageSize = 25;
export const chartKey = (host, chart) => JSON.stringify([host, chart]);
export function parseSelection(value, fallback = []) {
  if (value == null || value === "") return fallback;
  try {
    const list = Array.isArray(value) ? value : JSON.parse(value);
    return Array.isArray(list) ? [...new Set(list.filter((item) => typeof item === "string"))] : [];
  } catch {
    return [];
  }
}
export const selectedHosts = (value) => parseSelection(value, [localNode]);
export const selectedReadings = (value, hosts) =>
  parseSelection(
    value,
    hosts.flatMap((host) => ["system.cpu", "system.ram"].map((chart) => chartKey(host, chart))),
  );
export function toggleSelection(selection, id, checked) {
  return JSON.stringify(checked ? [...new Set([...selection, id])] : selection.filter((item) => item !== id));
}
export function chartChoice(key) {
  try {
    const pair = JSON.parse(key);
    return Array.isArray(pair) && pair.length === 2 && pair.every((item) => typeof item === "string") ? pair : null;
  } catch {
    return null;
  }
}
export function visibleChoices(values) {
  const hosts = selectedHosts(values.netdataHosts);
  const readings = new Set(selectedReadings(values.netdataReadings, hosts));
  const charts = new Set(parseSelection(values.netdataCharts));
  return [...new Set([...readings, ...charts])]
    .flatMap((key) => {
      const pair = chartChoice(key);
      return pair && hosts.includes(pair[0])
        ? [{ host: pair[0], chart: pair[1], key, reading: readings.has(key), history: charts.has(key) }]
        : [];
    })
    .sort((a, b) => hosts.indexOf(a.host) - hosts.indexOf(b.host));
}
export function filteredCatalog(charts, search = "") {
  const query = search.trim().toLocaleLowerCase();
  return charts.filter(({ id, title, family, context, dimensions }) =>
    [id, title, family, context, ...(dimensions ?? [])].join(" ").toLocaleLowerCase().includes(query),
  );
}
export function netdataText(locale, key) {
  const languages = ["en", "pl", "de", "es", "fr", "it"];
  return (copy[key] ?? [key])[Math.max(0, languages.indexOf(String(locale).toLowerCase().split(/[-_]/)[0]))] ?? key;
}
const copy = {
  globalCharts: [
    "Chart time range and refresh are controlled by the global chart settings.",
    "Zakres czasu i odświeżanie zależą od globalnych ustawień wykresów.",
    "Zeitraum und Aktualisierung folgen den globalen Diagrammeinstellungen.",
    "El intervalo y la actualización siguen los ajustes globales de gráficos.",
    "La période et l’actualisation suivent les réglages globaux des graphiques.",
    "Intervallo e aggiornamento seguono le impostazioni globali dei grafici.",
  ],
  hostScope: [
    "Hosts visible to the configured Agent or Parent. Cloud-only hosts must stream to this Parent or use their own Agent URL.",
    "Hosty widoczne dla skonfigurowanego Agenta lub Parent. Hosty wyłącznie w Cloud wymagają streamingu do Parent albo własnego adresu Agenta.",
    "Hosts des konfigurierten Agent oder Parent. Reine Cloud-Hosts benötigen Streaming zum Parent oder eine eigene Agent-URL.",
    "Hosts visibles para el Agent o Parent configurado. Los hosts solo en Cloud requieren streaming al Parent o su propia URL de Agent.",
    "Hôtes visibles par l’Agent ou le Parent configuré. Les hôtes uniquement Cloud nécessitent un streaming vers le Parent ou leur propre URL d’Agent.",
    "Host visibili all’Agent o Parent configurato. Gli host solo Cloud richiedono streaming al Parent o un proprio URL Agent.",
  ],
  trafficQuick: [
    "Quick access: network traffic speed (RX/TX)",
    "Szybki wybór: prędkość ruchu sieciowego (RX/TX)",
    "Schnellwahl: Netzwerkdurchsatz (RX/TX)",
    "Acceso rápido: velocidad de red (RX/TX)",
    "Accès rapide : débit réseau (RX/TX)",
    "Accesso rapido: velocità di rete (RX/TX)",
  ],
  trafficSource: [
    "Traffic source / interface",
    "Źródło ruchu / interfejs",
    "Datenverkehrsquelle / Schnittstelle",
    "Fuente de tráfico / interfaz",
    "Source du trafic / interface",
    "Fonte traffico / interfaccia",
  ],
  trafficReading: [
    "Current incoming and outgoing speed",
    "Aktualna prędkość przychodząca i wychodząca",
    "Aktueller ein- und ausgehender Durchsatz",
    "Velocidad actual entrante y saliente",
    "Débit entrant et sortant actuel",
    "Velocità attuale in ingresso e uscita",
  ],
  trafficHistory: [
    "Incoming and outgoing speed chart",
    "Wykres prędkości przychodzącej i wychodzącej",
    "Diagramm des ein- und ausgehenden Durchsatzes",
    "Gráfico de velocidad entrante y saliente",
    "Graphique du débit entrant et sortant",
    "Grafico della velocità in ingresso e uscita",
  ],

  category: [
    "Metric category",
    "Kategoria mierników",
    "Metrikkategorie",
    "Categoría de métricas",
    "Catégorie de métriques",
    "Categoria metriche",
  ],
  allCategories: [
    "All categories",
    "Wszystkie kategorie",
    "Alle Kategorien",
    "Todas las categorías",
    "Toutes les catégories",
    "Tutte le categorie",
  ],
  hosts: [
    "Monitored hosts",
    "Monitorowane hosty",
    "Überwachte Hosts",
    "Hosts monitorizados",
    "Hôtes surveillés",
    "Host monitorati",
  ],
  online: ["Online", "Online", "Online", "En línea", "En ligne", "Online"],
  offline: ["Offline", "Offline", "Offline", "Sin conexión", "Hors ligne", "Offline"],
  unknown: ["Unknown", "Nieznany", "Unbekannt", "Desconocido", "Inconnu", "Sconosciuto"],
  local: ["Local agent", "Lokalny agent", "Lokaler Agent", "Agente local", "Agent local", "Agente locale"],
  chosen: ["Selected", "Wybrane", "Ausgewählt", "Seleccionados", "Sélectionnés", "Selezionati"],
  chooseHost: ["Choose host", "Wybierz host", "Host wählen", "Elegir host", "Choisir un hôte", "Scegli host"],
  metrics: [
    "Available metrics",
    "Dostępne metryki",
    "Verfügbare Metriken",
    "Métricas disponibles",
    "Métriques disponibles",
    "Metriche disponibili",
  ],
  search: [
    "Search all metrics",
    "Szukaj we wszystkich metrykach",
    "Alle Metriken durchsuchen",
    "Buscar métricas",
    "Rechercher les métriques",
    "Cerca metriche",
  ],
  value: ["Current reading", "Aktualny odczyt", "Aktueller Wert", "Valor actual", "Valeur actuelle", "Valore attuale"],
  history: [
    "Historical chart",
    "Wykres historyczny",
    "Verlaufsdiagramm",
    "Gráfico histórico",
    "Graphique historique",
    "Grafico storico",
  ],
  period: [
    "History period",
    "Okres historii",
    "Verlaufszeitraum",
    "Período histórico",
    "Période historique",
    "Periodo storico",
  ],
  none: ["No results", "Brak wyników", "Keine Ergebnisse", "Sin resultados", "Aucun résultat", "Nessun risultato"],
  loading: ["Loading", "Wczytywanie", "Wird geladen", "Cargando", "Chargement", "Caricamento"],
  unavailable: ["Unavailable", "Niedostępne", "Nicht verfügbar", "No disponible", "Indisponible", "Non disponibile"],
  save: [
    "Save this service first, then reopen its editor to discover hosts and metrics.",
    "Najpierw zapisz usługę, potem otwórz jej edytor, aby wykryć hosty i metryki.",
    "Dienst zuerst speichern, dann Editor erneut öffnen.",
    "Guarda el servicio y vuelve a abrir el editor.",
    "Enregistrez le service puis rouvrez son éditeur.",
    "Salva il servizio e riapri l’editor.",
  ],
  help: [
    "Choose multiple hosts and toggle readings and history independently. Only the displayed page is queried.",
    "Wybierz wiele hostów; każdy odczyt i wykres włączysz osobno. Pobierane są tylko dane widocznej strony.",
    "Mehrere Hosts wählen und Werte und Diagramme einzeln aktivieren.",
    "Elige varios hosts y activa valores y gráficos por separado.",
    "Choisissez plusieurs hôtes et activez les valeurs et graphiques séparément.",
    "Scegli più host e abilita valori e grafici separatamente.",
  ],
  previous: ["Previous", "Poprzednia", "Zurück", "Anterior", "Précédent", "Precedente"],
  next: ["Next", "Następna", "Weiter", "Siguiente", "Suivant", "Successiva"],
  noSelection: [
    "No metrics selected",
    "Nie wybrano metryk",
    "Keine Metriken ausgewählt",
    "Sin métricas seleccionadas",
    "Aucune métrique sélectionnée",
    "Nessuna metrica selezionata",
  ],
};
