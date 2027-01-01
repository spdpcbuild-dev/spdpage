export const knowledgeFields = {
  paperlessngx: [
    "tag_count",
    "correspondent_count",
    "document_type_count",
    "storage_path_count",
    "character_count",
    "pdf",
    "image",
    "text",
    "other",
  ],
  changedetectionio: ["active", "paused", "errors", "muted", "neverChecked"],
  miniflux: ["unreadFeeds", "reportingFeeds"],
};
export const knowledgeTypes = Object.keys(knowledgeFields);
const defaults = {
  paperlessngx: ["tag_count", "document_type_count", "pdf", "image"],
  changedetectionio: ["active", "paused", "errors"],
  miniflux: ["unreadFeeds", "reportingFeeds"],
};
export const knowledgeSelected = (type, value) =>
  typeof value === "string"
    ? (knowledgeFields[type] ?? []).filter((key) => value.split(",").includes(key))
    : (defaults[type] ?? []);
export function knowledgeChange(type, value, key, enabled) {
  const selected = new Set(knowledgeSelected(type, value));
  if (enabled) selected.add(key);
  else selected.delete(key);
  return (knowledgeFields[type] ?? []).filter((item) => selected.has(item)).join(",") || "none";
}
const languages = ["en", "pl", "de", "es", "fr", "it"];
const copy = {
  heading: [
    "Aggregate details",
    "Szczegóły zbiorcze",
    "Aggregierte Details",
    "Detalles agregados",
    "Détails agrégés",
    "Dettagli aggregati",
  ],
  tag_count: ["Tags", "Tagi", "Tags", "Etiquetas", "Étiquettes", "Tag"],
  correspondent_count: [
    "Correspondents",
    "Korespondenci",
    "Korrespondenten",
    "Corresponsales",
    "Correspondants",
    "Corrispondenti",
  ],
  document_type_count: [
    "Document types",
    "Typy dokumentów",
    "Dokumenttypen",
    "Tipos de documentos",
    "Types de documents",
    "Tipi di documenti",
  ],
  storage_path_count: [
    "Storage paths",
    "Ścieżki przechowywania",
    "Speicherpfade",
    "Rutas de almacenamiento",
    "Chemins de stockage",
    "Percorsi di archiviazione",
  ],
  character_count: [
    "Characters indexed",
    "Znaki w indeksie",
    "Indizierte Zeichen",
    "Caracteres indexados",
    "Caractères indexés",
    "Caratteri indicizzati",
  ],
  pdf: ["PDF documents", "Dokumenty PDF", "PDF-Dokumente", "Documentos PDF", "Documents PDF", "Documenti PDF"],
  image: [
    "Image documents",
    "Dokumenty graficzne",
    "Bilddokumente",
    "Documentos de imagen",
    "Documents image",
    "Documenti immagine",
  ],
  text: [
    "Text documents",
    "Dokumenty tekstowe",
    "Textdokumente",
    "Documentos de texto",
    "Documents texte",
    "Documenti di testo",
  ],
  other: [
    "Other file types",
    "Inne typy plików",
    "Andere Dateitypen",
    "Otros tipos de archivos",
    "Autres types de fichiers",
    "Altri tipi di file",
  ],
  active: [
    "Active watches",
    "Aktywne obserwacje",
    "Aktive Überwachungen",
    "Vigilancias activas",
    "Surveillances actives",
    "Monitoraggi attivi",
  ],
  paused: [
    "Paused watches",
    "Wstrzymane obserwacje",
    "Pausierte Überwachungen",
    "Vigilancias en pausa",
    "Surveillances en pause",
    "Monitoraggi in pausa",
  ],
  errors: [
    "Watches with errors",
    "Obserwacje z błędami",
    "Überwachungen mit Fehlern",
    "Vigilancias con errores",
    "Surveillances en erreur",
    "Monitoraggi con errori",
  ],
  muted: [
    "Muted watches",
    "Wyciszone obserwacje",
    "Stummgeschaltete Überwachungen",
    "Vigilancias silenciadas",
    "Surveillances silencieuses",
    "Monitoraggi silenziati",
  ],
  neverChecked: [
    "Never checked",
    "Nigdy niesprawdzone",
    "Noch nie geprüft",
    "Nunca comprobadas",
    "Jamais vérifiées",
    "Mai controllati",
  ],
  unreadFeeds: [
    "Feeds with unread entries",
    "Kanały z nieprzeczytanymi wpisami",
    "Feeds mit ungelesenen Einträgen",
    "Fuentes con entradas sin leer",
    "Flux avec entrées non lues",
    "Feed con voci non lette",
  ],
  reportingFeeds: [
    "Feeds reporting counters",
    "Kanały z licznikami",
    "Feeds mit Zählern",
    "Fuentes con contadores",
    "Flux avec compteurs",
    "Feed con contatori",
  ],
};
export function knowledgeLabel(key, language = "en") {
  const i = languages.indexOf(language.toLowerCase().split(/[-_]/)[0]);
  return copy[key]?.[Math.max(0, i)] ?? key;
}
