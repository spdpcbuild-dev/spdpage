const labels = {
  truenasVersion: [
    "Disk details require TrueNAS widget version 2.",
    "Szczegóły dysków wymagają wersji 2 widżetu TrueNAS.",
    "Laufwerksdetails benötigen TrueNAS-Widget-Version 2.",
    "Los detalles de discos requieren la versión 2 del widget TrueNAS.",
    "Les détails des disques nécessitent la version 2 du widget TrueNAS.",
    "I dettagli dei dischi richiedono la versione 2 del widget TrueNAS.",
  ],
  choose: [
    "Select entries (multiple)",
    "Wybierz pozycje (wielokrotny wybór)",
    "Einträge auswählen (mehrere)",
    "Elegir entradas (múltiples)",
    "Sélectionner les entrées (plusieurs)",
    "Seleziona voci (multiple)",
  ],
  options: [
    "Extended readings",
    "Dane rozszerzone",
    "Erweiterte Messwerte",
    "Lecturas ampliadas",
    "Mesures avancées",
    "Letture estese",
  ],
  selection: [
    "Names or IDs (comma-separated; empty = all)",
    "Nazwy lub ID (po przecinku; puste = wszystkie)",
    "Namen oder IDs (Komma; leer = alle)",
    "Nombres o ID (comas; vacío = todos)",
    "Noms ou ID (virgules ; vide = tous)",
    "Nomi o ID (virgole; vuoto = tutti)",
  ],
  limit: [
    "Maximum rows",
    "Maksymalna liczba pozycji",
    "Maximale Zeilen",
    "Máximo de filas",
    "Nombre maximal de lignes",
    "Numero massimo di righe",
  ],
  devices: ["Devices", "Urządzenia", "Geräte", "Dispositivos", "Appareils", "Dispositivi"],
  hosts: ["Hosts", "Hosty", "Hosts", "Hosts", "Hôtes", "Host"],
  services: ["Services", "Usługi", "Dienste", "Servicios", "Services", "Servizi"],
  drives: ["Drives", "Dyski", "Laufwerke", "Unidades", "Disques", "Unità"],
  status: ["Status", "Stan", "Status", "Estado", "État", "Stato"],
  ip: ["IP address", "Adres IP", "IP-Adresse", "Dirección IP", "Adresse IP", "Indirizzo IP"],
  site: ["Site", "Lokalizacja", "Standort", "Sitio", "Site", "Sito"],
  group: ["Group", "Grupa", "Gruppe", "Grupo", "Groupe", "Gruppo"],
  health: ["Health", "Kondycja", "Zustand", "Salud", "Santé", "Salute"],
  expected: [
    "Expected state",
    "Oczekiwany stan",
    "Erwarteter Zustand",
    "Estado esperado",
    "État attendu",
    "Stato previsto",
  ],
  latency: [
    "Latency (24h average)",
    "Opóźnienie (średnia 24h)",
    "Latenz (24h Mittel)",
    "Latencia (media 24h)",
    "Latence (moyenne 24h)",
    "Latenza (media 24h)",
  ],
  uptime24: [
    "Uptime (24h)",
    "Dostępność (24h)",
    "Verfügbarkeit (24h)",
    "Disponibilidad (24h)",
    "Disponibilité (24h)",
    "Disponibilità (24h)",
  ],
  uptime7: [
    "Uptime (7d)",
    "Dostępność (7 dni)",
    "Verfügbarkeit (7T)",
    "Disponibilidad (7d)",
    "Disponibilité (7j)",
    "Disponibilità (7g)",
  ],
  type: ["Type", "Typ", "Typ", "Tipo", "Type", "Tipo"],
  checked: [
    "Last check",
    "Ostatni pomiar",
    "Letzte Prüfung",
    "Última comprobación",
    "Dernier contrôle",
    "Ultimo controllo",
  ],
  downSince: ["Down since", "Niedostępny od", "Ausgefallen seit", "Caído desde", "Indisponible depuis", "Inattivo da"],
  output: ["Check output", "Wynik sprawdzenia", "Prüfausgabe", "Resultado", "Résultat", "Risultato"],
  cpu: ["CPU", "CPU", "CPU", "CPU", "CPU", "CPU"],
  memory: ["Memory", "Pamięć", "Speicher", "Memoria", "Mémoire", "Memoria"],
  disk: ["Disk", "Dysk", "Datenträger", "Disco", "Disque", "Disco"],
  network: ["Network", "Sieć", "Netzwerk", "Red", "Réseau", "Rete"],
  temp: ["Temperature", "Temperatura", "Temperatur", "Temperatura", "Température", "Temperatura"],
  load: ["Load average", "Średnie obciążenie", "Durchschnittslast", "Carga media", "Charge moyenne", "Carico medio"],
  gpu: ["GPU", "GPU", "GPU", "GPU", "GPU", "GPU"],
  uptime: ["Uptime", "Czas działania", "Laufzeit", "Tiempo activo", "Temps de fonctionnement", "Tempo di attività"],
  updates: ["Updates", "Aktualizacje", "Updates", "Actualizaciones", "Mises à jour", "Aggiornamenti"],
  battery: ["Battery", "Bateria", "Akku", "Batería", "Batterie", "Batteria"],
  agent: [
    "Agent version",
    "Wersja agenta",
    "Agent-Version",
    "Versión del agente",
    "Version de l’agent",
    "Versione agente",
  ],
  model: ["Model", "Model", "Modell", "Modelo", "Modèle", "Modello"],
  capacity: ["Capacity", "Pojemność", "Kapazität", "Capacidad", "Capacité", "Capacità"],
  firmware: ["Firmware", "Firmware", "Firmware", "Firmware", "Firmware", "Firmware"],
  protocol: ["Protocol", "Protokół", "Protokoll", "Protocolo", "Protocole", "Protocollo"],
  hours: [
    "Power-on hours",
    "Godziny pracy",
    "Betriebsstunden",
    "Horas de uso",
    "Heures de fonctionnement",
    "Ore di funzionamento",
  ],
  online: ["Online", "Dostępny", "Online", "En línea", "En ligne", "Online"],
  offline: ["Offline", "Niedostępny", "Offline", "Sin conexión", "Hors ligne", "Offline"],
  unknown: ["Unknown", "Nieznany", "Unbekannt", "Desconocido", "Inconnu", "Sconosciuto"],
  paused: ["Paused", "Wstrzymany", "Pausiert", "Pausado", "En pause", "In pausa"],
  healthy: ["Healthy", "Prawidłowy", "Gesund", "Saludable", "Sain", "Sano"],
  unhealthy: ["Unhealthy", "Nieprawidłowy", "Fehlerhaft", "No saludable", "Dégradé", "Degradato"],
  warning: ["Warning", "Ostrzeżenie", "Warnung", "Advertencia", "Avertissement", "Avviso"],
  critical: ["Critical", "Krytyczny", "Kritisch", "Crítico", "Critique", "Critico"],
  unreachable: ["Unreachable", "Nieosiągalny", "Nicht erreichbar", "Inalcanzable", "Inaccessible", "Irraggiungibile"],
  passed: ["Passed", "Sprawny", "Bestanden", "Correcto", "Réussi", "Superato"],
  failedSmart: ["SMART failure", "Błąd SMART", "SMART-Fehler", "Fallo SMART", "Échec SMART", "Errore SMART"],
  failedScrutiny: [
    "Scrutiny failure",
    "Błąd Scrutiny",
    "Scrutiny-Fehler",
    "Fallo Scrutiny",
    "Échec Scrutiny",
    "Errore Scrutiny",
  ],
  failedBoth: [
    "SMART + Scrutiny failure",
    "Błąd SMART i Scrutiny",
    "SMART- und Scrutiny-Fehler",
    "Fallo SMART y Scrutiny",
    "Échec SMART et Scrutiny",
    "Errore SMART e Scrutiny",
  ],
  empty: [
    "No matching entries",
    "Brak pasujących pozycji",
    "Keine passenden Einträge",
    "Sin coincidencias",
    "Aucun résultat",
    "Nessuna corrispondenza",
  ],
  history: [
    "Recent measurements",
    "Ostatnie pomiary",
    "Letzte Messwerte",
    "Mediciones recientes",
    "Mesures récentes",
    "Misurazioni recenti",
  ],
};
export function serverLabel(key, language) {
  const index = ["en", "pl", "de", "es", "fr", "it"].indexOf(language?.split("-")[0]);
  return labels[key]?.[Math.max(0, index)] ?? key;
}

export const serverFields = {
  truenas: ["model", "type", "capacity"],
  netmap: [
    "status",
    "ip",
    "site",
    "group",
    "type",
    "health",
    "expected",
    "latency",
    "uptime24",
    "uptime7",
    "checked",
    "downSince",
    "history",
  ],
  checkmk: ["hosts", "services", "status", "output", "checked"],
  beszel: [
    "status",
    "cpu",
    "memory",
    "disk",
    "network",
    "temp",
    "load",
    "gpu",
    "uptime",
    "services",
    "updates",
    "battery",
    "agent",
    "checked",
  ],
  scrutiny: ["status", "hosts", "model", "capacity", "firmware", "protocol", "temp", "hours", "checked", "history"],
};
const defaults = {
  truenas: ["model", "type", "capacity"],
  netmap: ["status", "ip", "health", "latency", "uptime24"],
  checkmk: ["hosts", "services", "status", "output"],
  beszel: ["status", "cpu", "memory", "disk"],
  scrutiny: ["status", "hosts", "model", "temp", "hours"],
};
export const split = (value) =>
  typeof value === "string"
    ? value
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean)
    : [];
export function serverSelection(type, value) {
  return typeof value === "string"
    ? split(value).filter((key) => serverFields[type]?.includes(key))
    : (defaults[type] ?? []);
}
export function serverChange(type, value, key, enabled) {
  const selected = new Set(serverSelection(type, value));
  if (enabled) selected.add(key);
  else selected.delete(key);
  return [...selected].join(",") || "none";
}
export const serverOptions = ["serverDetails", "serverSelection", "serverLimit"];
export function limitOf(value) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 100 ? parsed : 20;
}
export function chooseRows(rows, value, limit) {
  const selected = split(value).map((part) => part.toLowerCase());
  return rows
    .filter(
      (row) =>
        !selected.length || [row.id, row.name, row.host].some((part) => selected.includes(String(part).toLowerCase())),
    )
    .slice(0, limitOf(limit));
}

export function numeric(value, format) {
  return typeof value === "number" && Number.isFinite(value) ? format(value) : undefined;
}
