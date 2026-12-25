// What applications and websites are for, so that bookmarks can be put in order. Everything is looked up here, in the
// browser: no list of links leaves the page.
// A topic has a name for its section, beginnings of words that a section with the same purpose may already have in its
// name, and its applications. "|" separates applications that do different things: those that do the same stand together.
export const topics = [
  {
    id: "movies",
    icon: "mdi-movie-open",
    names: [
      "Movies and series",
      "Filmy i seriale",
      "Filme und Serien",
      "Películas y series",
      "Films et séries",
      "Film e serie",
    ],
    words: "film movie kino cinema pelicul serial series serie serien tv telewiz multimedia media medien medios",
    apps: `plex jellyfin emby kodi stremio channels threadfin tvheadend dispatcharr xteve ersatztv dizquetv tunarr
      | seerr overseerr jellyseerr ombi petio requestrr doplarr
      | radarr sonarr whisparr medusa sickchill sickgear couchpotato flexget autobrr
      | bazarr subgen recyclarr configarr profilarr notifiarr maintainerr janitorr huntarr cleanuparr decluttarr boxarr
      | tdarr unmanic fileflows handbrake makemkv tinymediamanager kometa posterizarr filebot
      | tautulli jellystat tracearr streamystats watchstate wizarr jfago membarr
      | trakt imdb themoviedb tmdb thetvdb tvdb letterboxd filmweb rottentomatoes justwatch simkl tvtime upflix metacritic`,
  },
  {
    id: "streaming",
    icon: "mdi-play-circle",
    names: ["Streaming", "Streaming", "Streaming", "Streaming", "Streaming", "Streaming"],
    words: "stream vod rozrywk entertain unterhalt entreten divert intratten",
    apps: `netflix primevideo disneyplus disney hbomax hbo max appletv skyshowtime hulu paramountplus peacock crunchyroll player
      canalplus polsatboxgo tvpvod cdapremium viaplay dazn eleven eurosport mubi wakanim ard zdf arte raiplay rtve
      | youtube youtubetv twitch kick vimeo dailymotion cda rumble odysee invidious freetube piped`,
  },
  {
    id: "music",
    icon: "mdi-music",
    names: ["Music", "Muzyka", "Musik", "Música", "Musique", "Musica"],
    words: "muzyk music musik musiq audio radio podcast",
    apps: `navidrome airsonic subsonic gonic funkwhale koel ampache lyrion plexamp mopidy musicassistant volumio moode roon jellyamp supersonic
      | spotify tidal deezer applemusic youtubemusic musicyoutube soundcloud qobuz bandcamp amazonmusic
      | lidarr headphones slskd soulseek deemix lidatube soularr spotdl metube
      | songkong picard musicbrainz beets mp3tag betanin wrtag discogs
      | podgrab audiogram pinepods castopod pocketcasts radio azuracast icecast
      | lastfm listenbrainz maloja koito multiscrobbler`,
  },
  {
    id: "photos",
    icon: "mdi-image-multiple",
    names: ["Photos", "Zdjęcia", "Fotos", "Fotos", "Photos", "Foto"],
    words: "zdjec photo foto galer picture bilder imag",
    apps: `immich photoprism googlephotos photosgoogle icloudphotos librephotos lychee piwigo photoview pigallery2 ente damselfly nextcloudphotos amazonphotos
      | immichpowertools immichkiosk immichframe immichgo
      | flickr 500px unsplash pexels pixabay`,
  },
  {
    id: "books",
    icon: "mdi-book-open-page-variant",
    names: [
      "Books and comics",
      "Książki i komiksy",
      "Bücher und Comics",
      "Libros y cómics",
      "Livres et BD",
      "Libri e fumetti",
    ],
    words: "ksiaz book buch libr livre ebook czyta lektur komiks comic manga",
    apps: `calibre calibreweb kavita komga audiobookshelf booklore ubooquity lanraragi stump mylar mylar3 readarr lazylibrarian bookshelf shelfmark openbooks kapowarr tranga suwayomi
      | goodreads lubimyczytac hardcover storygraph legimi audible storytel empikgo kindle gutenberg wolnelektury`,
  },
  {
    id: "downloads",
    icon: "mdi-download",
    names: ["Downloads", "Pobieranie", "Downloads", "Descargas", "Téléchargements", "Download"],
    words: "pobier download torrent herunter descarg telecharg scaric",
    apps: `qbittorrent transmission deluge rtorrent rutorrent flood vuetorrent utorrent aria2 ariang
      | sabnzbd nzbget nzbhydra nzbhydra2
      | prowlarr jackett flaresolverr byparr qui crossseed autobrrui
      | jdownloader jdownloader2 pyload ytdlp youtubedl tubearchivist pinchflat tubesync youtubedlmaterial gallerydl archivebox`,
  },
  {
    id: "games",
    icon: "mdi-gamepad-variant",
    names: ["Games", "Gry", "Spiele", "Juegos", "Jeux", "Giochi"],
    words: "gry gier gra game gaming spiel jueg jeu gioc",
    apps: `steam epicgames epic gog battlenet battle ubisoft ubisoftconnect eaapp origin rockstargames rockstar xbox playstation psn nintendo humblebundle itchio
      | wargaming worldoftanks wot worldofwarships worldofwarcraft diablo diablo4 leagueoflegends riotgames minecraft roblox fortnite tarkov
      | romm emulatorjs retroarch gamevault gaseous questarr gamarr playnite drop retroachievements
      | crafty craftycontroller pterodactyl pelican amp gamedig pufferpanel sunshine moonlight parsec geforcenow wolf
      | isthereanydeal gg gryonline ign gamespot howlongtobeat maxroll icyveins wowhead nexusmods curseforge`,
  },
  {
    id: "home",
    icon: "mdi-home-assistant",
    names: ["Smart home", "Inteligentny dom", "Smart Home", "Casa inteligente", "Maison connectée", "Casa smart"],
    words: "smart inteligen automaty domoti haus casa maison iot",
    apps: `homeassistant hass openhab domoticz homey homebridge iobroker fibaro hubitat scrypted gladys
      | zigbee2mqtt zwavejs zwavejsui zwave esphome tasmota tasmoadmin tasmobackup nodered mosquitto mqttexplorer emqx matter wled shelly tuya hue
      | frigate blueiris zoneminder shinobi agentdvr motioneye kerberos unifiprotect go2rtc doubletake viseron moonfire
      | evcc solaredge solarman victron huaweifusionsolar fusionsolar emoncms energa tauron pgnig growatt
      | octoprint mainsail fluidd bambulab obico printables thingiverse makerworld spoolman manyfold`,
  },
  {
    id: "network",
    icon: "mdi-lan",
    names: ["Network", "Sieć", "Netzwerk", "Red", "Réseau", "Rete"],
    words: "siec sieci network netzwerk redes reseau rete lan wan firewall router",
    apps: `mikrotik routeros winbox webfig mikr mikrotikmanager unifi unifinetwork omada pfsense opnsense openwrt fritzbox asusrouter tplink tplinkdeco ubiquiti ddwrt cisco aruba
      | adguardhome adguard pihole technitium blocky unbound nextdns controld
      | nginxproxymanager npm npmplus traefik caddy haproxy swag zoraxy pangolin nginx cosmos
      | wireguard wgeasy wgdashboard tailscale headscale headplane netbird zerotier openvpn firezone twingate netmaker gluetun ipsec
      | cloudflare cloudflared cloudflaretunnel ddns ddnsupdater duckdns noip dynu ovh porkbun namecheap godaddy
      | netmap netalertx pialert netbox nautobot phpipam lansweeper netdisco fing watchyourlan zenmap scanopy ipam
      | speedtest speedtesttracker myspeed openspeedtest librespeed fast iperf smokeping wavemon`,
  },
  {
    id: "servers",
    icon: "mdi-server",
    names: [
      "Servers and containers",
      "Serwery i kontenery",
      "Server und Container",
      "Servidores y contenedores",
      "Serveurs et conteneurs",
      "Server e container",
    ],
    words: "server serwer servidor serveur kontener contain conten docker homelab infra host virtual wirtual",
    apps: `proxmox proxmoxbackupserver pbs esxi vsphere vcenter xcpng xenorchestra hyperv unraid truenas synology dsm qnap openmediavault omv casaos zimaos umbrel hexos cockpit webmin
      | portainer dockge komodo yacht rancher lens kubernetes k3s argocd dockhand arcane swarmpit nomad coolify dokku caprover dokploy
      | dozzle logdy watchtower diun whatsupdocker wud cup dockcheck tugtainer dockerhub hub ghcr quay linuxserver
      | rustdesk guacamole apacheguacamole anydesk teamviewer meshcentral meshcentral2 remotely nomachine kasm webtop novnc termix nexterm sshwifty wetty shellngn rdp dwservice splashtop
      | ansible semaphore awx terraform puppet chef action1 intune sccm ninjarmm tacticalrmm fleet snipeit glpi
      | ipmi idrac ilo pikvm jetkvm nanokvm amt meshcommander ups nut nutui peanut`,
  },
  {
    id: "monitoring",
    icon: "mdi-monitor-dashboard",
    names: ["Monitoring", "Monitoring", "Überwachung", "Supervisión", "Surveillance", "Monitoraggio"],
    words: "monitor nadzor uberwach surveil supervis metryk metric status statyst observ",
    apps: `uptimekuma gatus statping healthchecks cachet upptime uptimerobot checkmate statuspage betterstack kener peekaping
      | grafana prometheus influxdb chronograf victoriametrics kibana elasticsearch loki graylog splunk signoz openobserve seq
      | beszel glances netdata zabbix checkmk librenms nagios icinga cacti observium prtg pulse dashdot munin pandora wazuh crowdsec scanservjs
      | scrutiny smartctl diskover diskusage
      | ntfy gotify apprise pushover alertmanager changedetection`,
  },
  {
    id: "backup",
    icon: "mdi-backup-restore",
    names: ["Backups", "Kopie zapasowe", "Datensicherung", "Copias de seguridad", "Sauvegardes", "Backup"],
    words: "backup kopi sauvegard sicher respaldo archiw",
    apps: `hbm homelabbackupmanager borg borgbackup borgbase borgwarehouse vorta restic backrest duplicati duplicacy kopia veeam urbackup proxmoxbackup zerobyte luckybackup timeshift acronis bacula databasus pgbackweb
      | syncthing resilio resiliosync rclone rcloneui freefilesync gobackup unison`,
  },
  {
    id: "files",
    icon: "mdi-folder",
    names: [
      "Files and cloud",
      "Pliki i chmura",
      "Dateien und Cloud",
      "Archivos y nube",
      "Fichiers et cloud",
      "File e cloud",
    ],
    words: "plik file datei archivo fichier cloud chmur wolke nube nuage nuvol dysk storage",
    apps: `nextcloud owncloud opencloud seafile ocis pydio filerun cloudreve
      | googledrive drive drivegoogle onedrive dropbox mega icloud pcloud box protondrive sharepoint wetransfer
      | filebrowser filebrowserquantum filestash sftpgo minio garage copyparty sambaweb krusader doublecommander transfersh pingvin pingvinshare gokapi psitransfer pairdrop localsend snapdrop erugo zipline picoshare xbackbone`,
  },
  {
    id: "documents",
    icon: "mdi-file-document",
    names: [
      "Documents and notes",
      "Dokumenty i notatki",
      "Dokumente und Notizen",
      "Documentos y notas",
      "Documents et notes",
      "Documenti e note",
    ],
    words: "dokument document notat note notiz nota zapisk wiki wiedz knowledge wissen",
    apps: `paperless paperlessngx paperlessai paperlessgpt docspell papermerge mayan teedy papra docuseal documenso
      | stirlingpdf bentopdf ilovepdf smallpdf convertx gotenberg pdfding ittools omnitools cyberchef
      | onlyoffice collabora googledocs docs docsgoogle googlesheets sheets sheetsgoogle office microsoft365 office365 libreoffice cryptpad excel word
      | obsidian notion joplin trilium triliumnext memos siyuan logseq evernote onenote googlekeep keep keepgoogle standardnotes flatnotes silverbullet affine appflowy docmost blinko hedgedoc
      | bookstack wikijs dokuwiki mediawiki outline xwiki confluence docusaurus mkdocs
      | excalidraw drawio diagrams tldraw miro whiteboard mermaid`,
  },
  {
    id: "office",
    icon: "mdi-briefcase",
    names: [
      "Work and planning",
      "Praca i planowanie",
      "Arbeit und Planung",
      "Trabajo y planificación",
      "Travail et planning",
      "Lavoro e pianificazione",
    ],
    words:
      "prac biur office work arbeit trabaj travail lavor plan zadan task todo aufgab tarea tache kalend calend produkt produc",
    apps: `googlecalendar calendar calendargoogle calcom radicale baikal davx5 nextcloudcalendar
      | vikunja todoist tasksmd ticktick microsofttodo trello planka wekan kanboard focalboard asana clickup monday jira openproject leantime plane taiga
      | kimai traggo clockify toggl solidtime activitywatch
      | linkedin pracujpl justjoinit nofluffjobs theprotocol rocketjobs indeed useme glassdoor olxpraca upwork fiverr
      | canva figma penpot adobe photopea gimp`,
  },
  {
    id: "security",
    icon: "mdi-shield-lock",
    names: [
      "Passwords and security",
      "Hasła i bezpieczeństwo",
      "Passwörter und Sicherheit",
      "Contraseñas y seguridad",
      "Mots de passe et sécurité",
      "Password e sicurezza",
    ],
    words: "hasl password passwort contrasen passe bezpiecz secur sicher segur sicurez",
    apps: `vaultwarden bitwarden 1password keepass keepassxc keeweb passbolt psono lastpass protonpass dashlane enpass infisical vault 2fauth
      | authentik authelia keycloak pocketid zitadel tinyauth voidauth lldap casdoor kanidm oauth2proxy logto
      | virustotal haveibeenpwned shodan malwarebytes eset esetprotect kaspersky bitdefender openvas greenbone fail2ban ssllabs`,
  },
  {
    id: "development",
    icon: "mdi-code-tags",
    names: ["Programming", "Programowanie", "Entwicklung", "Programación", "Développement", "Programmazione"],
    words: "prog dev kod code entwick desarr develop git repo",
    apps: `github gitlab gitea forgejo bitbucket codeberg gogs onedev gist
      | jenkins drone woodpecker teamcity circleci n8n activepieces windmill kestra zapier ifttt huginn
      | codeserver vscode codespaces coder jupyter jupyterlab stackblitz codepen replit
      | adminer phpmyadmin pgadmin pgadmin4 cloudbeaver dbeaver mongoexpress redisinsight nocodb baserow teable supabase pocketbase directus appwrite
      | stackoverflow npmjs pypi packagist mdn devdocs w3schools developer microsoftlearn learnmicrosoft regex101 postman hoppscotch swagger
      | vercel netlify wordpress ghost strapi webflow plesk cpanel directadmin hostinger lhpl
      | googleanalytics analytics analyticsgoogle searchconsole googlesearchconsole matomo umami plausible posthog semrush ahrefs pagespeed`,
  },
  {
    id: "ai",
    icon: "mdi-robot-outline",
    names: [
      "Artificial intelligence",
      "Sztuczna inteligencja",
      "Künstliche Intelligenz",
      "Inteligencia artificial",
      "Intelligence artificielle",
      "Intelligenza artificiale",
    ],
    words: "ai ki ia sztuczn llm gpt artific kunstlich",
    apps: `chatgpt openai gemini copilot perplexity mistral deepseek grok huggingface poe qwen kimi
      | openwebui ollama lmstudio librechat anythingllm localai lobechat sillytavern flowise dify langflow litellm
      | comfyui automatic1111 stablediffusion invokeai fooocus midjourney leonardo civitai suno udio elevenlabs whisper runway`,
  },
  {
    id: "news",
    icon: "mdi-newspaper",
    names: ["News", "Wiadomości", "Nachrichten", "Noticias", "Actualités", "Notizie"],
    words: "wiadom news nachrichten noticia nouvel actual notizi rss prasa",
    apps: `freshrss miniflux ttrss tinytinyrss commafeed feedly inoreader newsblur readyou glance
      | wallabag linkwarden linkding karakeep hoarder raindrop shaarli pocket instapaper readeck shiori omnivore grimoire
      | onet wp interia gazeta tvn24 rmf24 rmffm radiozet bbc cnn reuters guardian spiegel tagesschau elpais elmundo lemonde lefigaro corriere repubblica googlenews newsgoogle
      | hackernews ycombinator theverge arstechnica techcrunch engadget wired antyweb spidersweb benchmark purepc telepolis dobreprogramy chip komputerswiat videocardz tomshardware anandtech techpowerup guru3d servethehome`,
  },
  {
    id: "social",
    icon: "mdi-forum",
    names: [
      "Social and chat",
      "Społeczności i rozmowy",
      "Soziales und Chat",
      "Redes sociales y chat",
      "Réseaux sociaux et chat",
      "Social e chat",
    ],
    words: "spolecz social sozial soc chat komunik messag rozmow nachrichtendien mensaj forum community",
    apps: `facebook instagram tiktok x twitter threads bluesky mastodon pinterest snapchat vk nk
      | reddit wykop lemmy quora discourse elektroda 4programmers digg
      | messenger whatsapp telegram signal discord slack teams microsoftteams matrix element rocketchat mattermost zulip mumble teamspeak skype zoom googlemeet meet jitsi viber wechat
      | buffer metricool hootsuite metabusiness businessfacebook creatorstudio`,
  },
  {
    id: "mail",
    icon: "mdi-email",
    names: ["Mail", "Poczta", "E-Mail", "Correo", "Messagerie", "Posta"],
    words: "mail poczt email post correo courriel messagerie",
    apps: `gmail mailgoogle outlook outlooklive protonmail proton yahoomail icloudmail zoho fastmail tutanota onetpoczta wppoczta o2 gmx webde
      | roundcube rainloop snappymail sogo mailcow mailu mailinabox stalwart poste zimbra thunderbird mailpit mailhog
      | simplelogin addy anonaddy resend mailchimp sendgrid brevo listmonk`,
  },
  {
    id: "money",
    icon: "mdi-bank",
    names: ["Money", "Finanse", "Finanzen", "Finanzas", "Finances", "Finanze"],
    words: "finans finance finanz bank pieniad money geld diner argent budzet budget",
    apps: `mbank pkobp ipko ing santander pekao pekao24 millennium aliorbank alior bnpparibas creditagricole nestbank veloblank revolut wise n26 citibank bankmillennium toyotabank inteligo
      | paypal blik przelewy24 payu stripe
      | fireflyiii firefly actualbudget actual ynab ghostfolio maybe wallos sure ezbookkeeping invoiceninja
      | xtb binance coinbase kraken bossa tradingview stooq bankier investing coinmarketcap coingecko
      | podatki epuap gov zus pue mobywatel biznesgov ceidg ksef fakturownia infakt wfirma`,
  },
  {
    id: "shopping",
    icon: "mdi-cart",
    names: ["Shopping", "Zakupy", "Einkaufen", "Compras", "Achats", "Acquisti"],
    words: "zakup sklep shop store einkauf compra achat acquist",
    apps: `allegro amazon ebay aliexpress temu shein olx vinted allegrolokalnie kleinanzeigen etsy wallapop leboncoin subito
      | xkom morele mediaexpert mediamarkt rtveuroagd euro komputronik proline alternate mindfactory newegg caseking pccomponentes ldlc
      | ceneo geizhals idealo pcpartpicker camelcamelcamel pepper mydealz keepa skapiec
      | ikea castorama leroymerlin obi decathlon zalando biedronka lidl rossmann empik
      | grocy mealie tandoor kitchenowl homebox inpost dhl dpd ups17 parcelsapp`,
  },
  {
    id: "travel",
    icon: "mdi-map",
    names: [
      "Maps and travel",
      "Mapy i podróże",
      "Karten und Reisen",
      "Mapas y viajes",
      "Cartes et voyages",
      "Mappe e viaggi",
    ],
    words: "map podroz travel reis viaj voyag viagg nawig",
    apps: `googlemaps maps mapsgoogle openstreetmap waze mapy targeo komoot strava garmin garminconnect alltrails ridewithgps trailforks
      | dawarich owntracks traccar adventurelog wanderer fittrackee
      | booking airbnb ryanair wizzair lot skyscanner googleflights kayak trivago flixbus pkp koleo jakdojade rozkladpkp uber bolt bahn sncf trenitalia renfe blablacar
      | teslamate lubelogger hammond tesla
      | windy accuweather meteo imgw weathercom ventusky`,
  },
  {
    id: "learning",
    icon: "mdi-school",
    names: ["Learning", "Nauka", "Lernen", "Aprendizaje", "Apprentissage", "Studio"],
    words: "nauk edukac education lern aprend apprent stud szkol school schul",
    apps: `wikipedia kiwix wikihow wolframalpha
      | duolingo memrise anki quizlet babbel etutor busuu
      | udemy coursera khanacademy pluralsight skillshare edx codecademy freecodecamp datacamp moodle
      | deepl googletranslate translate translategoogle libretranslate diki pons dictcc linguee reverso languagetool`,
  },
  {
    id: "search",
    icon: "mdi-earth",
    names: [
      "Search engines",
      "Wyszukiwarki",
      "Suchmaschinen",
      "Buscadores",
      "Moteurs de recherche",
      "Motori di ricerca",
    ],
    words: "szukaj wyszuk search such buscador recherche ricerca",
    apps: "google duckduckgo bing startpage brave bravesearch ecosia qwant kagi searxng searx whoogle yahoo yandex",
  },
];

const languages = ["en", "pl", "de", "es", "fr", "it"];
export const topicName = (topic, language) =>
  topic.names[
    Math.max(
      0,
      languages.indexOf(
        String(language ?? "en")
          .slice(0, 2)
          .toLowerCase(),
      ),
    )
  ];

export const plain = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replaceAll("ł", "l")
    .replaceAll("ß", "ss")
    .replaceAll("+", "plus")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// application -> its topic and the place of what it does
const known = new Map();
topics.forEach((topic) =>
  topic.apps.split("|").forEach((apps, task) =>
    apps
      .split(/\s+/)
      .filter(Boolean)
      .forEach((app) => known.has(app) || known.set(app, { topic: topic.id, task, app })),
  ),
);

// The longest run of words that is an application: "Uptime Kuma (NAS)" is found as "uptimekuma".
function among(words) {
  for (let length = Math.min(4, words.length); length > 0; length -= 1) {
    for (let start = 0; start + length <= words.length; start += 1) {
      const found = known.get(words.slice(start, start + length).join(""));
      if (found) return found;
    }
  }
  return null;
}

const split = (value) =>
  plain(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

// The name tells more than the address: a "Plex" may stand at 192.168.1.10:32400.
export function whatIs({ name, href }) {
  const byName = among(split(String(name ?? "").replace(/([a-z])\.([a-z])/gi, "$1$2"))) ?? among(split(name));
  if (byName) return byName;
  let host = "";
  try {
    host = new URL(href).hostname;
  } catch {
    return null;
  }
  if (/^[\d.]+$/.test(host) || host.includes(":")) return null;
  const labels = host.replace(/^www\./, "").split(".");
  return among(labels.slice(0, Math.max(1, labels.length - 1)).map((label) => plain(label).replace(/[^a-z0-9]/g, "")));
}
