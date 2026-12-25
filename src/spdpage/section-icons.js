// Icons for sections, suggested by the words in their names. The pictures are in public/spdpage/sections,
// taken from Material Design Icons (Apache-2.0), so they work without the internet. In settings.yaml they are
// written as Homepage writes them: "mdi-lan".
const topics = [
  // [beginnings of words, without accents, in the six languages of the interface; icons, the best first]
  ["net sieci siec lan wan netz red redes reseau rete reti", "lan router-network ip-network access-point-network"],
  ["rout firewall mikrotik unifi vlan zapor cortafuegos pare", "router-wireless wall-fire router-network lan"],
  ["wifi wi-fi wlan bezprzewod inalambr sans-fil", "wifi access-point router-wireless"],
  ["vpn proxy tunnel tunel wireguard", "vpn shield-lock transit-connection-variant"],
  ["dns domen domain dominio", "dns web earth"],
  ["monitor nadzor uberwach surveill supervis status stan watch obserw", "monitor-dashboard chart-line pulse gauge"],
  ["stat metryk metric grafan wykres chart analy anali estadist", "chart-line chart-bar chart-areaspline finance"],
  ["alert alarm notif powiadom benachricht avis", "bell alert bell-ring"],
  ["log dziennik protokol registr journal", "text-box-search file-document script-text"],
  ["server serwer servidor serveur homelab infra host maszyn", "server server-network desktop-tower"],
  ["admin zarzadz manage verwalt gestion gestione system system narzedzia", "tools cog console tune"],
  ["narzed tool util werkzeug herramient outil strument", "tools hammer-wrench toolbox wrench"],
  ["docker kontener contain conten portainer kubern", "docker cube-outline package-variant kubernetes"],
  ["virtual wirtual maszyny vm proxmox hyper", "server-plus monitor-multiple layers-triple"],
  ["storage dysk disk nas magazyn speicher almacen stockage archiv festplat pamiec", "harddisk nas database"],
  ["backup kopi copia sauvegarde sicher respaldo archiw", "backup-restore cloud-upload content-save archive"],
  ["baz database datenbank base sql", "database table server"],
  ["cloud chmur wolke nube nuage nuvol", "cloud cloud-sync cloud-outline"],
  ["plik file datei archivo fichier folder dokument document", "folder file-document folder-multiple"],
  ["pobier download torrent herunter descarg telecharg scaric", "download download-network tray-arrow-down magnet"],
  ["media multimedia medien medios mediow", "play-box-multiple multimedia movie-open television-play"],
  ["film movie kino cinema pelicul", "movie-open filmstrip popcorn"],
  ["seria series tv telewiz fernseh televis episod", "television television-play youtube-tv"],
  ["stream vod rozrywk entertain unterhalt divert entreten", "play-circle cast television-play popcorn"],
  ["muzyk music musik audio radio spotify podcast", "music radio podcast headphones"],
  ["zdjec photo foto galer picture bild imag", "image-multiple camera image"],
  ["ksiaz book buch libr livre ebook czyta lektur", "book-open-page-variant bookshelf library"],
  ["gry gier gra game gaming spiel jueg jeu gioc", "gamepad-variant controller-classic dice-multiple"],
  ["automat autom arr automaty", "robot cogs sync lightning-bolt"],
  ["dom home house haus casa maison smart inteligen", "home home-automation home-assistant lightbulb"],
  ["swiat light lamp licht luz lumi", "lightbulb lamp"],
  ["energ prad power strom electr solar fotowolt", "lightning-bolt solar-power flash power-plug"],
  ["kamer camera cctv kameras telecamer", "cctv camera video"],
  ["secur bezpiecz sicherheit segur sicurez hasl password auth", "shield-lock key lock shield-check"],
  ["ai sztuczn llm gpt intelligen ki ia", "robot-outline brain creation chip"],
  ["prog dev code kod entwick desarr develop git repo", "code-tags git source-branch console"],
  ["test lab eksper sandbox", "flask test-tube beaker"],
  ["aplik app anwend", "apps application view-grid"],
  ["uslug serv dienst servic", "apps cogs view-dashboard"],
  ["produkt produc biur office buro praca work arbeit trabaj travail lavor", "briefcase clipboard-check desk"],
  ["mail poczt email post correo courriel", "email inbox at"],
  ["chat komunik messag rozmow nachricht mensaj", "chat forum message-text"],
  ["spolecz forum fora social community commun gemein comunid", "account-group forum chat"],
  ["kalend calend termin", "calendar calendar-check clock"],
  ["notat note notiz nota zapisk wiki wiedz knowledge wissen", "note-text notebook lightbulb-on"],
  ["zadan task todo aufgab tarea tache", "checkbox-marked-outline clipboard-list format-list-checks"],
  ["finans finance bank pieniad money geld diner argent budzet budget", "cash bank wallet finance"],
  ["zakup sklep shop store einkauf compra achat acquist allegro", "cart store shopping tag"],
  ["wiadom news nachrichten noticia nouvell notizi rss prasa", "newspaper rss bullhorn"],
  ["nauk scien wissenschaft cienc education edukac szkol school schul", "school atom flask"],
  ["tech technik hardware sprzet komputer computer pc", "chip desktop-tower laptop memory"],
  ["druk print impres imprim stamp 3d", "printer printer-3d cube-outline"],
  ["telefon phone mobil handy movil", "cellphone tablet phone"],
  ["podroz travel reis viaj voyag viagg", "airplane bag-suitcase compass"],
  ["map nawig loka standort ubicac", "map map-marker earth"],
  ["samoch auta car coche voiture macchin motor", "car car-wrench gas-station"],
  ["zdrow health gesund salud sante salute fitness sport trening", "heart-pulse dumbbell run"],
  ["jedzen kuchn przepis food recip kitchen koch cocina cuisin cucin", "silverware-fork-knife chef-hat food-apple"],
  ["pogod weather wetter tiempo clima meteo", "weather-partly-cloudy thermometer weather-rainy"],
  ["rodzin family familie famil dziec kids kinder", "account-heart account-group baby-face-outline"],
  ["zwierz pet haustier mascot animal", "paw dog cat"],
  ["ogrod garden garten jardin giardin rosl", "flower tree sprout"],
  ["projekt project proyect progett", "rocket-launch folder-star clipboard-list"],
  ["ulub favor favourit preferid star", "star heart bookmark"],
  ["zaklad bookmark lesezeich marcad signet segnalib link", "bookmark link-variant web"],
  ["internet web stron site online www", "web earth link-variant"],
  ["grafik design graph projektow", "palette pencil-ruler brush"],
  ["www hosting wordpress cms blog", "web pencil post"],
].map(([words, icons]) => [words.split(" "), icons.split(" ")]);

const general = "folder star apps view-dashboard home heart bookmark tag flag cube-outline layers-triple rocket-launch";

export const sectionIcons = [...new Set([...general.split(" "), ...topics.flatMap(([, icons]) => icons)])].sort();
const names = new Set(sectionIcons);

const plain = (value) =>
  String(value)
    .toLowerCase()
    .replaceAll("ł", "l")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// Short beginnings such as "ai" or "tv" must be whole words; longer ones may start a word.
const fits = (word, beginning) =>
  word === beginning ||
  (beginning.length > 2 && word.startsWith(beginning)) ||
  (word.length > 2 && beginning.startsWith(word));

// Icons for a name such as "Network" or "Sieć i serwery": the best of each topic first.
export function matchingIcons(name) {
  const words = plain(name)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const found = words.flatMap((word) =>
    topics
      .map(([beginnings, icons]) => [
        Math.max(0, ...beginnings.filter((item) => fits(word, item)).map((item) => item.length)),
        icons,
      ])
      .filter(([length]) => length)
      .sort(([left], [right]) => right - left)
      .map(([, icons]) => icons),
  );
  const mixed = [0, 1, 2, 3].flatMap((place) => found.map((icons) => icons[place])).filter(Boolean);
  return [...new Set(mixed)].map((icon) => `mdi-${icon}`);
}

// A few general ones after them, so that there is always something to choose from.
export const suggestIcons = (name, limit = 12) =>
  [...new Set([...matchingIcons(name), ...general.split(" ").map((icon) => `mdi-${icon}`)])].slice(0, limit);

// Where the picture of "mdi-lan" is, when it is one of these; other names still come from Homepage's address.
export function sectionIconUrl(icon) {
  const name = /^mdi-(.+?)(\.svg)?$/.exec(icon)?.[1];
  return names.has(name) ? `/spdpage/sections/${name}.svg` : null;
}

// Among application icons in their own colours a drawing has one too, always the same for the same picture.
const hues = [168, 205, 232, 268, 325, 2, 22, 145];
export const hueOf = (icon) => hues[[...icon].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7) % 8];
