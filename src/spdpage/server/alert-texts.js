// What the notifications say. {host}, {disk}, {value} and {limit} are filled in.
const texts = {
  en: {
    offline: "{host} does not answer",
    online: "{host} answers again",
    temperature: "{host}: temperature {value}°C (limit {limit}°C)",
    cooled: "{host}: temperature is back to {value}°C",
    disk: "{host}: disk {disk} is {value}% full (limit {limit}%)",
    freed: "{host}: disk {disk} is down to {value}%",
    failing: "{host}: SMART reports a failure of drive {disk}. Copy your data now.",
    wearing: "{host}: drive {disk} shows signs of a coming failure (SMART)",
    healthy: "{host}: SMART of drive {disk} is fine again",
    test: "Test message. Notifications work.",
  },
  pl: {
    offline: "{host} nie odpowiada",
    online: "{host} znowu odpowiada",
    temperature: "{host}: temperatura {value}°C (próg {limit}°C)",
    cooled: "{host}: temperatura spadła do {value}°C",
    disk: "{host}: dysk {disk} zajęty w {value}% (próg {limit}%)",
    freed: "{host}: dysk {disk} zajęty już tylko w {value}%",
    failing: "{host}: SMART zgłasza awarię dysku {disk}. Skopiuj dane od razu.",
    wearing: "{host}: dysk {disk} ma objawy zbliżającej się awarii (SMART)",
    healthy: "{host}: SMART dysku {disk} znowu w porządku",
    test: "Wiadomość testowa. Powiadomienia działają.",
  },
  de: {
    offline: "{host} antwortet nicht",
    online: "{host} antwortet wieder",
    temperature: "{host}: Temperatur {value}°C (Grenze {limit}°C)",
    cooled: "{host}: Temperatur wieder bei {value}°C",
    disk: "{host}: Laufwerk {disk} ist zu {value}% belegt (Grenze {limit}%)",
    freed: "{host}: Laufwerk {disk} ist nur noch zu {value}% belegt",
    failing: "{host}: SMART meldet einen Ausfall des Laufwerks {disk}. Daten sofort sichern.",
    wearing: "{host}: Laufwerk {disk} zeigt Anzeichen eines nahenden Ausfalls (SMART)",
    healthy: "{host}: SMART des Laufwerks {disk} ist wieder in Ordnung",
    test: "Testnachricht. Die Benachrichtigungen funktionieren.",
  },
  es: {
    offline: "{host} no responde",
    online: "{host} vuelve a responder",
    temperature: "{host}: temperatura {value}°C (límite {limit}°C)",
    cooled: "{host}: la temperatura ha bajado a {value}°C",
    disk: "{host}: el disco {disk} está al {value}% (límite {limit}%)",
    freed: "{host}: el disco {disk} ha bajado al {value}%",
    failing: "{host}: SMART informa de un fallo del disco {disk}. Copia tus datos ya.",
    wearing: "{host}: el disco {disk} muestra señales de un fallo próximo (SMART)",
    healthy: "{host}: el SMART del disco {disk} vuelve a estar bien",
    test: "Mensaje de prueba. Las notificaciones funcionan.",
  },
  fr: {
    offline: "{host} ne répond pas",
    online: "{host} répond de nouveau",
    temperature: "{host} : température {value}°C (seuil {limit}°C)",
    cooled: "{host} : température redescendue à {value}°C",
    disk: "{host} : disque {disk} rempli à {value}% (seuil {limit}%)",
    freed: "{host} : disque {disk} redescendu à {value}%",
    failing: "{host} : SMART signale une panne du disque {disk}. Copiez vos données tout de suite.",
    wearing: "{host} : le disque {disk} montre des signes de panne prochaine (SMART)",
    healthy: "{host} : le SMART du disque {disk} est de nouveau bon",
    test: "Message d’essai. Les notifications fonctionnent.",
  },
  it: {
    offline: "{host} non risponde",
    online: "{host} risponde di nuovo",
    temperature: "{host}: temperatura {value}°C (limite {limit}°C)",
    cooled: "{host}: la temperatura è scesa a {value}°C",
    disk: "{host}: il disco {disk} è pieno al {value}% (limite {limit}%)",
    freed: "{host}: il disco {disk} è sceso al {value}%",
    failing: "{host}: SMART segnala un guasto del disco {disk}. Copia subito i dati.",
    wearing: "{host}: il disco {disk} mostra segni di un guasto imminente (SMART)",
    healthy: "{host}: lo SMART del disco {disk} è di nuovo a posto",
    test: "Messaggio di prova. Le notifiche funzionano.",
  },
};

export function alertText(kind, language, values = {}) {
  const table = texts[String(language ?? "en").slice(0, 2)] ?? texts.en;
  return table[kind].replace(/\{(\w+)\}/g, (_match, name) => String(values[name] ?? ""));
}
export const alertLanguages = Object.keys(texts);
export const alertKinds = (language) => Object.keys(texts[language]);
