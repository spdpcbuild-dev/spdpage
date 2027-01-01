// Additional endpoints are administrator-saved literal LAN/VPN addresses.
// No DNS lookup/rebinding, userinfo, paths, query strings, loopback, public or metadata IPs.
const MAX_AGENTS = 8;
const privateIPv4 = (host) => {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!match) return false;
  const [a, b, c, d] = match.slice(1).map(Number);
  if ([a, b, c, d].some((n) => n > 255)) return false;
  return (
    a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
  );
};

export function parseNetdataAgents(value) {
  if (value == null || value === "") return { agents: [], valid: true };
  if (typeof value !== "string" || value.length > 4096) return { agents: [], valid: false };
  const lines = value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length > MAX_AGENTS) return { agents: [], valid: false };
  const agents = [];
  for (const line of lines) {
    const match = /^([^=]{1,80})\s*=\s*(https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}:\d{1,5}\/?)(?:\s*)$/i.exec(line);
    if (!match) return { agents: [], valid: false };
    const name = match[1].trim();
    if (!name || /[\x00-\x1f\x7f]/.test(name)) return { agents: [], valid: false };
    try {
      const url = new URL(match[2]);
      if (
        !privateIPv4(url.hostname) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        url.pathname !== "/" ||
        (Number(url.port) === 0 && !/:(80|443)\/?$/.test(match[2]))
      )
        return { agents: [], valid: false };
      if (agents.some((a) => a.url === url.origin)) return { agents: [], valid: false };
      agents.push({ name, url: url.origin });
    } catch {
      return { agents: [], valid: false };
    }
  }
  return { agents, valid: true };
}

const labels = {
  en: [
    "Additional Netdata agents",
    "Up to 8, one per line: PC = http://192.168.1.25:19999. Use explicit private LAN/VPN IPv4 and port, without credentials or paths. Save before selecting hosts. Offline agents stay listed; only reachable agents can provide data.",
    "Invalid or duplicate agent address. Use name = http://private-ip:port.",
  ],
  pl: [
    "Dodatkowe agenty Netdata",
    "Do 8, jeden na wiersz: PC = http://192.168.1.25:19999. Podaj prywatny adres IPv4 LAN/VPN i port, bez danych logowania ani ścieżki. Zapisz przed wyborem hostów. Agenty offline pozostają na liście; dane zwracają tylko dostępne agenty.",
    "Nieprawidłowy lub powtórzony adres agenta. Użyj nazwa = http://prywatny-ip:port.",
  ],
  de: [
    "Zusätzliche Netdata-Agenten",
    "Bis zu 8, eine Zeile pro Agent: PC = http://192.168.1.25:19999. Private LAN/VPN-IPv4 und Port, ohne Zugangsdaten oder Pfad. Vor der Host-Auswahl speichern. Offline-Agenten bleiben sichtbar; nur erreichbare Agenten liefern Daten.",
    "Ungültige oder doppelte Agentenadresse. Format: Name = http://private-ip:port.",
  ],
  es: [
    "Agentes Netdata adicionales",
    "Hasta 8, uno por línea: PC = http://192.168.1.25:19999. IPv4 privada LAN/VPN y puerto, sin credenciales ni ruta. Guarda antes de seleccionar hosts. Los agentes sin conexión siguen en la lista; solo los accesibles proporcionan datos.",
    "Dirección inválida o duplicada. Usa nombre = http://ip-privada:puerto.",
  ],
  fr: [
    "Agents Netdata supplémentaires",
    "Jusqu’à 8, un par ligne : PC = http://192.168.1.25:19999. IPv4 privée LAN/VPN et port, sans identifiants ni chemin. Enregistrer avant de sélectionner les hôtes. Les agents hors ligne restent listés ; seuls les agents joignables fournissent les données.",
    "Adresse invalide ou en double. Utiliser nom = http://ip-privee:port.",
  ],
  it: [
    "Agent Netdata aggiuntivi",
    "Fino a 8, uno per riga: PC = http://192.168.1.25:19999. IPv4 privata LAN/VPN e porta, senza credenziali o percorso. Salva prima di selezionare gli host. Gli agent offline restano elencati; solo quelli raggiungibili forniscono dati.",
    "Indirizzo non valido o duplicato. Usa nome = http://ip-privato:porta.",
  ],
};
export const agentLabels = (locale) => labels[String(locale).toLowerCase().split(/[-_]/)[0]] ?? labels.en;
