// What qBittorrent torrents without connections are called by Sonarr and Radarr. They report such a torrent with the
// same status as a real error, and only this sentence, in the language of the application, tells them apart.
// A sentence that is not here is treated as a problem, so nothing is hidden by mistake.
const stalled = new Set([
  "The download is stalled with no connections",
  "Pobieranie utknęło bez połączeń",
  "Der Download ist ohne Verbindung stehen geblieben",
  "La descarga está parada sin conexiones",
  "Le téléchargement est bloqué sans aucune connexion",
  "O download está parado sem conexões",
  "De download is vastgelopen zonder verbindingen",
  "La baixada està estancada sense connexions",
  "A letöltés kapcsolat hiányában áll",
  "Allalaadimine on seiskunud, sest ühendusi pole.",
  "Bağlantı kesildi indirme işlemi durduruldu",
  "Lataus on jäätynyt, koska yhdistettyjä lähteitä ei ole.",
  "Lejupielāde ir apstājusies, jo nav savienojumu",
  "Sťahovanie sa zaseklo, nie sú žiadne pripojenia",
  "Завантаження зупиняється без підключення",
  "Загрузка не активна, т.к. нет соединений",
  "Изтеглянето е спряло без никакви връзки (stalled)",
  "ההורדה מושהית ללא חיבורים",
  "下載因無連線而停止",
  "下载因无连接而停止",
  "연결이 없어 다운로드가 멈췄습니다",
]);

const lower = (value) => String(value ?? "").toLowerCase();

// Whether an entry of the queue of Sonarr, Radarr or Lidarr waits for a person: a warning, an error, a blocked import.
// A torrent that only waits for someone to download from goes on by itself.
export const isStuck = ({ status, trackedDownloadState: tracked, trackedDownloadStatus: health, errorMessage }) =>
  ["warning", "error"].includes(lower(health)) ||
  ["failed", "downloadclientunavailable"].includes(lower(status)) ||
  (lower(status) === "warning" && !stalled.has(errorMessage?.trim())) ||
  ["importBlocked", "failedPending", "failed"].includes(tracked);

// Why the application complains, in its own words
export const reasonOf = ({ statusMessages, errorMessage }) =>
  (statusMessages ?? []).flatMap(({ messages }) => messages ?? []).find(Boolean) || errorMessage;

// The notification says which download it is and why; of many, the first one and how many more there are.
export function stuckAttention(queue) {
  const found = (queue ?? []).filter(isStuck);
  if (!found.length) return false;
  // A whole season is one download, though there can be an entry for each episode.
  const names = new Set(found.map(({ release }) => release));
  const [{ release, reason }] = found;
  const value = [[release, reason].filter(Boolean).join(": "), names.size > 1 && `(+${names.size - 1})`]
    .filter(Boolean)
    .join(" ");
  return { about: "downloads", text: "attentionStuck", ...(value && { value }) };
}
