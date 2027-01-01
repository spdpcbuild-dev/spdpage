// Display-only taxonomy; chart keys and API queries remain unchanged.
const languages = ["en", "pl", "de", "es", "fr", "it"];
const translated = (values, locale) =>
  values[Math.max(0, languages.indexOf(String(locale).toLowerCase().split(/[-_]/)[0]))];

const categories = [
  [
    "cpu",
    [
      "CPU and system load",
      "Procesor i obciążenie systemu",
      "CPU und Systemlast",
      "CPU y carga del sistema",
      "CPU et charge système",
      "CPU e carico di sistema",
    ],
    /^(?:cpu|system\.(?:cpu|load|processes|interrupts|ctxt|forks)|cpufreq|sched|pressure\.cpu)/,
  ],
  [
    "memory",
    [
      "Memory and swap",
      "Pamięć RAM i swap",
      "Speicher und Swap",
      "Memoria y swap",
      "Mémoire et swap",
      "Memoria e swap",
    ],
    /^(?:mem|memory|ram|swap|system\.(?:ram|swap|pg|memory)|pressure\.memory)/,
  ],
  [
    "storage",
    [
      "Disks and file systems",
      "Dyski i systemy plików",
      "Datenträger und Dateisysteme",
      "Discos y sistemas de archivos",
      "Disques et systèmes de fichiers",
      "Dischi e filesystem",
    ],
    /^(?:disk|filesystem|mdstat|btrfs|zfs|smartd|smartctl|system\.(?:io|disk)|pressure\.io|nvme|raid)/,
  ],
  [
    "network",
    [
      "Network and interfaces",
      "Sieć i interfejsy",
      "Netzwerk und Schnittstellen",
      "Red e interfaces",
      "Réseau et interfaces",
      "Rete e interfacce",
    ],
    /^(?:net[._]|ipv[46]|ip\.|tcp|udp|icmp|system\.(?:ipv|net|tcp|udp)|wireguard|nfacct|softnet|conntrack|sctp)/,
  ],
  [
    "hardware",
    [
      "Sensors and hardware",
      "Czujniki i sprzęt",
      "Sensoren und Hardware",
      "Sensores y hardware",
      "Capteurs et matériel",
      "Sensori e hardware",
    ],
    /^(?:sensors|hwmon|thermal|temperature|power|ups|apcupsd|nvidia|gpu|intel_gpu|amd_gpu|ipmi|rapl)/,
  ],
  [
    "containers",
    [
      "Containers and virtual machines",
      "Kontenery i maszyny wirtualne",
      "Container und virtuelle Maschinen",
      "Contenedores y máquinas virtuales",
      "Conteneurs et machines virtuelles",
      "Container e macchine virtuali",
    ],
    /^(?:cgroup|docker|container|kube|podman|libvirt|qemu|lxc|k8s)/,
  ],
  [
    "applications",
    [
      "Applications and services",
      "Aplikacje i usługi",
      "Anwendungen und Dienste",
      "Aplicaciones y servicios",
      "Applications et services",
      "Applicazioni e servizi",
    ],
    /^(?:apps|app|systemd|services|service|nginx|apache|mysql|postgres|redis|mongodb|php|traefik|prometheus|web|dns|bind|unbound|pihole|adguard|go\.d|web_log|rabbitmq|elasticsearch)/,
  ],
  [
    "monitoring",
    [
      "Netdata monitoring",
      "Monitoring Netdata",
      "Netdata-Überwachung",
      "Monitorización de Netdata",
      "Surveillance Netdata",
      "Monitoraggio Netdata",
    ],
    /^(?:netdata|statsd|health|alarm)/,
  ],
  [
    "system",
    [
      "Other system metrics",
      "Pozostałe metryki systemowe",
      "Weitere Systemmetriken",
      "Otras métricas del sistema",
      "Autres métriques système",
      "Altre metriche di sistema",
    ],
    /^(?:system|users|groups|uptime|proc|os|kernel|entropy|clock|time|interrupts)/,
  ],
  [
    "other",
    ["Other metrics", "Pozostałe metryki", "Andere Metriken", "Otras métricas", "Autres métriques", "Altre metriche"],
    /./,
  ],
];

const labels = {
  "system.uptime": [
    "System uptime",
    "Czas działania systemu",
    "Systemlaufzeit",
    "Tiempo de actividad",
    "Disponibilité du système",
    "Tempo di attività del sistema",
  ],
  "sensors.temperature": ["Temperature", "Temperatura", "Temperatur", "Temperatura", "Température", "Temperatura"],
  "system.temperature": [
    "System temperature",
    "Temperatura systemu",
    "Systemtemperatur",
    "Temperatura del sistema",
    "Température système",
    "Temperatura di sistema",
  ],
  "apps.processes": [
    "Application processes",
    "Procesy aplikacji",
    "Anwendungsprozesse",
    "Procesos de aplicación",
    "Processus des applications",
    "Processi delle applicazioni",
  ],

  "system.cpu": [
    "CPU utilization",
    "Wykorzystanie procesora",
    "CPU-Auslastung",
    "Uso de CPU",
    "Utilisation CPU",
    "Utilizzo CPU",
  ],
  "cpu.cpu": [
    "CPU core utilization",
    "Wykorzystanie rdzenia procesora",
    "CPU-Kernauslastung",
    "Uso del núcleo CPU",
    "Utilisation du cœur CPU",
    "Utilizzo del core CPU",
  ],
  "system.load": [
    "System load average",
    "Średnie obciążenie systemu",
    "Mittlere Systemlast",
    "Carga media del sistema",
    "Charge moyenne du système",
    "Carico medio di sistema",
  ],
  "system.ram": [
    "RAM usage",
    "Wykorzystanie pamięci RAM",
    "RAM-Auslastung",
    "Uso de RAM",
    "Utilisation de la RAM",
    "Utilizzo RAM",
  ],
  "system.swap": [
    "Swap usage",
    "Wykorzystanie pamięci swap",
    "Swap-Auslastung",
    "Uso de swap",
    "Utilisation du swap",
    "Utilizzo swap",
  ],
  "system.processes": [
    "Running and blocked processes",
    "Procesy uruchomione i zablokowane",
    "Laufende und blockierte Prozesse",
    "Procesos activos y bloqueados",
    "Processus actifs et bloqués",
    "Processi attivi e bloccati",
  ],
  "system.interrupts": [
    "Hardware interrupts",
    "Przerwania sprzętowe",
    "Hardware-Interrupts",
    "Interrupciones de hardware",
    "Interruptions matérielles",
    "Interrupt hardware",
  ],
  "system.ctxt": [
    "Context switches",
    "Przełączenia kontekstu",
    "Kontextwechsel",
    "Cambios de contexto",
    "Changements de contexte",
    "Cambi di contesto",
  ],
  "system.forks": [
    "New processes",
    "Nowe procesy",
    "Neue Prozesse",
    "Procesos nuevos",
    "Nouveaux processus",
    "Nuovi processi",
  ],
  "system.io": [
    "Total disk I/O throughput",
    "Łączna przepustowość odczytu i zapisu dysków",
    "Gesamter Datenträgerdurchsatz",
    "Rendimiento total de discos",
    "Débit total des disques",
    "Throughput totale dei dischi",
  ],
  "disk.io": [
    "Disk read/write throughput",
    "Prędkość odczytu i zapisu dysku",
    "Datenträger-Lese-/Schreibdurchsatz",
    "Velocidad de lectura/escritura",
    "Débit de lecture/écriture",
    "Velocità di lettura/scrittura",
  ],
  "disk.ops": [
    "Disk I/O operations",
    "Operacje wejścia/wyjścia dysku",
    "Datenträger-E/A-Operationen",
    "Operaciones de E/S",
    "Opérations E/S disque",
    "Operazioni I/O disco",
  ],
  "disk.util": [
    "Disk activity",
    "Obciążenie dysku",
    "Datenträgerauslastung",
    "Actividad del disco",
    "Activité du disque",
    "Attività disco",
  ],
  "disk.await": [
    "Disk I/O latency",
    "Czas odpowiedzi dysku",
    "Datenträgerlatenz",
    "Latencia del disco",
    "Latence disque",
    "Latenza disco",
  ],
  "disk.space": [
    "File system space",
    "Zajętość systemu plików",
    "Dateisystem-Speicherplatz",
    "Espacio del sistema de archivos",
    "Espace du système de fichiers",
    "Spazio del filesystem",
  ],
  "disk.inodes": [
    "File system inodes",
    "Wykorzystanie i-węzłów",
    "Dateisystem-Inodes",
    "Inodos del sistema de archivos",
    "Inodes du système de fichiers",
    "Inode del filesystem",
  ],
  "system.net": [
    "Total network traffic speed (RX/TX)",
    "Aktualna łączna prędkość ruchu sieciowego (RX/TX)",
    "Gesamter aktueller Netzwerkdurchsatz (RX/TX)",
    "Velocidad total actual del tráfico de red (RX/TX)",
    "Débit réseau total actuel (RX/TX)",
    "Velocità totale attuale del traffico di rete (RX/TX)",
  ],
  "net.net": [
    "Network receive/transmit throughput",
    "Prędkość odbierania i wysyłania danych",
    "Netzwerk-Empfang/Sendedurchsatz",
    "Velocidad de recepción/envío",
    "Débit réseau entrant/sortant",
    "Velocità ricezione/trasmissione",
  ],
  "net.packets": [
    "Network packets",
    "Pakiety sieciowe",
    "Netzwerkpakete",
    "Paquetes de red",
    "Paquets réseau",
    "Pacchetti di rete",
  ],
  "net.errors": [
    "Network errors",
    "Błędy interfejsu sieciowego",
    "Netzwerkfehler",
    "Errores de red",
    "Erreurs réseau",
    "Errori di rete",
  ],
  "net.drops": [
    "Dropped network packets",
    "Odrzucone pakiety sieciowe",
    "Verworfene Netzwerkpakete",
    "Paquetes descartados",
    "Paquets réseau rejetés",
    "Pacchetti scartati",
  ],
  "system.ipv4": ["IPv4 traffic", "Ruch IPv4", "IPv4-Datenverkehr", "Tráfico IPv4", "Trafic IPv4", "Traffico IPv4"],
  "system.ipv6": ["IPv6 traffic", "Ruch IPv6", "IPv6-Datenverkehr", "Tráfico IPv6", "Trafic IPv6", "Traffico IPv6"],
  "mem.available": [
    "Available RAM",
    "Dostępna pamięć RAM",
    "Verfügbarer RAM",
    "RAM disponible",
    "RAM disponible",
    "RAM disponibile",
  ],
  "mem.committed": [
    "Committed memory",
    "Zadeklarowana pamięć RAM",
    "Zugesicherter Speicher",
    "Memoria comprometida",
    "Mémoire engagée",
    "Memoria impegnata",
  ],
  "mem.swapio": [
    "Swap read/write activity",
    "Odczyt i zapis pamięci swap",
    "Swap-Lese-/Schreibaktivität",
    "Lectura/escritura de swap",
    "Lecture/écriture swap",
    "Lettura/scrittura swap",
  ],
  "mem.pgfaults": [
    "Memory page faults",
    "Błędy stron pamięci",
    "Speicher-Seitenfehler",
    "Fallos de página",
    "Défauts de page mémoire",
    "Errori di pagina",
  ],
  "disk.backlog": [
    "Disk I/O queue depth",
    "Długość kolejki operacji dysku",
    "Datenträger-E/A-Warteschlange",
    "Cola de E/S del disco",
    "File d’attente E/S disque",
    "Coda I/O disco",
  ],
  "disk.iotime": [
    "Disk I/O time",
    "Czas wykonywania operacji dysku",
    "Datenträger-E/A-Zeit",
    "Tiempo de E/S del disco",
    "Temps E/S disque",
    "Tempo I/O disco",
  ],
  "net.speed": [
    "Interface link speed",
    "Prędkość łącza interfejsu",
    "Verbindungsgeschwindigkeit",
    "Velocidad del enlace",
    "Vitesse de liaison",
    "Velocità del collegamento",
  ],
  "net.carrier": [
    "Interface link state",
    "Stan łącza interfejsu",
    "Verbindungsstatus",
    "Estado del enlace",
    "État de liaison",
    "Stato del collegamento",
  ],
  "system.softirqs": [
    "Software interrupts",
    "Przerwania programowe",
    "Software-Interrupts",
    "Interrupciones de software",
    "Interruptions logicielles",
    "Interrupt software",
  ],
  "system.intr": [
    "Interrupt rate",
    "Częstotliwość przerwań",
    "Interrupt-Rate",
    "Tasa de interrupciones",
    "Fréquence des interruptions",
    "Frequenza degli interrupt",
  ],
  "system.uptime": [
    "System uptime",
    "Czas pracy systemu",
    "Systemlaufzeit",
    "Tiempo de actividad",
    "Durée de fonctionnement",
    "Tempo di attività",
  ],
};

export function metricCategory(metric) {
  const sources = [metric.context, metric.id].filter(Boolean).map((value) => value.toLowerCase());
  return (
    categories.find(([key, , pattern]) => key !== "other" && sources.some((value) => pattern.test(value)))?.[0] ??
    "other"
  );
}
export const categoryName = (locale, key) =>
  translated(categories.find(([id]) => id === key)?.[1] ?? categories.at(-1)[1], locale);
export function metricName(metric, locale) {
  const known = labels[metric.context] ?? labels[metric.id];
  if (!known)
    return metric.title && metric.title !== metric.id ? metric.title : String(metric.id ?? "").replace(/[._]+/g, " ");
  // Netdata's family identifies a filesystem, device, interface or CPU core.
  // Keep the full chart identifier as a separate searchable reference.
  const instance =
    metric.family &&
    ![
      "system",
      "cpu",
      "ram",
      "disk",
      "network",
      "net",
      "swap",
      "load",
      "processes",
      "interrupts",
      "uptime",
      "io",
      "memory",
    ].includes(metric.family.toLowerCase())
      ? metric.family
      : "";
  const suffix =
    instance ||
    (metric.context && metric.id && metric.context !== metric.id
      ? metric.title?.match(/\(([^()]+)\)\s*$/)?.[1] || metric.id
      : "");
  return [translated(known, locale), suffix].filter(Boolean).join(" — ");
}
const bandwidthContexts = ["system.net", "net.net", "system.ipv4", "system.ipv6"];
const trafficContext = (metric) => metric.context || metric.id;
export const isTrafficMetric = (metric) => bandwidthContexts.includes(trafficContext(metric));
export function trafficMetrics(metrics, locale) {
  return metrics
    .filter(isTrafficMetric)
    .sort(
      (a, b) =>
        bandwidthContexts.indexOf(trafficContext(a)) - bandwidthContexts.indexOf(trafficContext(b)) ||
        metricName(a, locale).localeCompare(metricName(b, locale), locale),
    );
}
const commonDimensions = {
  user: [
    "User processes",
    "Procesy użytkownika",
    "Benutzerprozesse",
    "Procesos de usuario",
    "Processus utilisateur",
    "Processi utente",
  ],
  system: [
    "System processes",
    "Procesy systemowe",
    "Systemprozesse",
    "Procesos del sistema",
    "Processus système",
    "Processi di sistema",
  ],
  idle: ["Idle", "Bezczynność", "Leerlauf", "Inactivo", "Inactif", "Inattivo"],
  iowait: ["I/O wait", "Oczekiwanie na I/O", "E/A-Wartezeit", "Espera de E/S", "Attente E/S", "Attesa I/O"],
  used: ["Used", "Zajęte", "Belegt", "Usado", "Utilisé", "Utilizzato"],
  free: ["Free", "Wolne", "Frei", "Libre", "Libre", "Libero"],
  available: ["Available", "Dostępne", "Verfügbar", "Disponible", "Disponible", "Disponibile"],
  cached: ["Cached", "Pamięć podręczna", "Cache", "Caché", "Cache", "Cache"],
  buffers: ["Buffers", "Bufory", "Puffer", "Búferes", "Tampons", "Buffer"],
  read: ["Read", "Odczyt", "Lesen", "Lectura", "Lecture", "Lettura"],
  write: ["Write", "Zapis", "Schreiben", "Escritura", "Écriture", "Scrittura"],
  running: ["Running", "Uruchomione", "Laufend", "En ejecución", "En cours", "In esecuzione"],
  blocked: ["Blocked", "Zablokowane", "Blockiert", "Bloqueado", "Bloqué", "Bloccato"],
};
const dimensionContexts = {
  "system.cpu": ["user", "system", "idle", "iowait"],
  "cpu.cpu": ["user", "system", "idle", "iowait"],
  "system.ram": ["used", "free", "available", "cached", "buffers"],
  "system.swap": ["used", "free", "available"],
  "disk.space": ["used", "free", "available"],
  "system.io": ["read", "write"],
  "disk.io": ["read", "write"],
  "system.processes": ["running", "blocked"],
  "apps.processes": ["running", "blocked"],
};
const directionLabels = {
  received: [
    "Incoming (RX)",
    "Ruch przychodzący (RX)",
    "Eingehend (RX)",
    "Tráfico entrante (RX)",
    "Trafic entrant (RX)",
    "Traffico in ingresso (RX)",
  ],
  sent: [
    "Outgoing (TX)",
    "Ruch wychodzący (TX)",
    "Ausgehend (TX)",
    "Tráfico saliente (TX)",
    "Trafic sortant (TX)",
    "Traffico in uscita (TX)",
  ],
};
const trafficDirection = (name) =>
  String(name)
    .match(/(?:^|[|:.,/ ])(received|sent)$/i)?.[1]
    ?.toLowerCase();
export function trafficDimension(metric, name, locale) {
  const direction = isTrafficMetric(metric) && trafficDirection(name);
  if (!direction) {
    const key = String(name).toLowerCase();
    const context = trafficContext(metric);
    return dimensionContexts[context]?.includes(key) ? translated(commonDimensions[key], locale) : name;
  }
  const instance = String(name)
    .slice(0, -direction.length)
    .replace(/[|:.,/ ]+$/, "");
  return [translated(directionLabels[direction], locale), instance].filter(Boolean).join(" — ");
}
export const trafficValue = (metric, name, value) =>
  isTrafficMetric(metric) && trafficDirection(name) && Number.isFinite(value) ? Math.abs(value) : value;

const recommendedContexts = [
  ["system.cpu", 1],
  ["system.load", 1],
  ["system.ram", 1],
  ["mem.available", 1],
  ["system.swap", 1],
  ["system.processes", 1],
  ["system.uptime", 1],
  ["system.io", 1],
  ["disk.space", 8],
  ["disk.io", 6],
  ["disk.util", 6],
  ["disk.await", 4],
  ["disk.ops", 4],
  ["system.net", 1],
  ["net.net", 8],
  ["net.errors", 6],
  ["net.drops", 6],
  ["net.packets", 4],
  ["system.ipv4", 1],
  ["system.ipv6", 1],
  ["sensors.temperature", 6],
  ["system.temperature", 4],
  ["apps.processes", 1],
];
const virtualInterface = (metric) =>
  /(?:^|[\s.|:/_-])(?:veth|docker|br-|cni|virbr|loopback|lo(?:$|[ ._-])|tun|tap|tailscale|wg)/i.test(
    [metric.id, metric.family, metric.title].filter(Boolean).join(" "),
  );
export function recommendedCatalog(metrics, saved = []) {
  const selected = new Set(saved);
  const known = new Map(recommendedContexts.map(([context, limit]) => [context, { limit, candidates: [] }]));
  for (const metric of metrics) {
    const group = known.get(metric.context || metric.id);
    if (group) group.candidates.push(metric);
  }
  for (const [context, { limit, candidates }] of known) {
    candidates.sort(
      (a, b) =>
        (context.startsWith("net.") ? Number(virtualInterface(a)) - Number(virtualInterface(b)) : 0) ||
        a.id.localeCompare(b.id),
    );
    for (const metric of candidates.slice(0, limit)) selected.add(metric.id);
  }
  return metrics.filter((metric) => selected.has(metric.id));
}
const networkRank = (metric) => {
  const keys = ["system.net", "net.net", "net.errors", "net.drops", "net.packets", "system.ipv4", "system.ipv6"];
  const index = keys.indexOf(metric.context || metric.id);
  return index < 0 ? keys.length : index;
};
const normalizeSearch = (value) =>
  String(value)
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/ł/g, "l");
const trafficSearch = (metric, locale) =>
  isTrafficMetric(metric)
    ? [
        translated(directionLabels.received, locale),
        translated(directionLabels.sent, locale),
        "RX TX download upload incoming outgoing bandwidth",
        locale === "pl" ? "transfer sieciowy przepustowość prędkość odbierania wysyłania aktualna" : "",
      ].join(" ")
    : "";
export function catalogGroups(metrics, locale, query = "", category = "all") {
  const search = normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
  return categories.flatMap(([id]) => {
    if (category !== "all" && category !== id) return [];
    const items = metrics
      .filter(
        (metric) =>
          metricCategory(metric) === id &&
          search.every((term) =>
            normalizeSearch(
              [
                metricName(metric, locale),
                trafficSearch(metric, locale),
                categoryName(locale, id),
                metric.id,
                metric.title,
                metric.family,
                metric.context,
                metric.units,
                ...(metric.dimensions ?? []),
                ...(metric.dimensions ?? []).map((name) => trafficDimension(metric, name, locale)),
              ].join(" "),
            ).includes(term),
          ),
      )
      .sort(
        (a, b) =>
          (id === "network" ? networkRank(a) - networkRank(b) : 0) ||
          metricName(a, locale).localeCompare(metricName(b, locale), locale) ||
          a.id.localeCompare(b.id),
      );
    return items.length ? [{ id, label: categoryName(locale, id), items }] : [];
  });
}
