[English](spdpage.md) | **Polski**

# Instrukcja SPDpage

SPDpage czyta tę samą konfigurację co Homepage 2.11. Żeby przejść, zmień tylko linię `image` w pliku compose. Folder `/app/config`, port 3000 i wszystkie zmienne `HOMEPAGE_*` zostają bez zmian; `SPDPAGE_*` też działają. Twoje pliki YAML zmieniają się tylko wtedy, gdy edytujesz je w przeglądarce.

## Wygląd

Otwórz **Ustawienia** kołem zębatym w stopce i wybierz motyw, tapetę, rozmycie szkła, styl ikon i układ sekcji. **Klasyczny** przywraca oryginalny wygląd Homepage, razem z `background`, `theme` i `color` z `settings.yaml`.

Motyw, tapetę i styl ikon można dowolnie mieszać. Tapetę wgrasz z pliku albo pobierzesz z linku; zapisanie nowej własnej usuwa poprzednią.

Wygląd linków ustawisz w **Edytuj > Zakładki**, pod listą grup:

- **Gdzie pokazać linki** ma trzy możliwości: przyciski z listą nad hostami, te same przyciski pod hostami albo klasyczne grupy na dole strony.
- Wszystkie przyciski są tak szerokie jak najszerszy z nich, a **Wyrównanie przycisków** ustawia je po lewej, na środku albo po prawej.
- W **Menu Zakładek** wszystkie linki są pod jednym przyciskiem. Jego własne ustawienia na tej samej stronie decydują, czy się rozwija, czy otwiera jako okno, i dają mu osobną kolejność.
- **Nazwy linków** pozwalają pokazać same ikony, także na listach, które otwierają się z przycisków.

**Wyszukiwarka** ma jedno miejsce: wśród widgetów nagłówka albo obok nazwy strony. W obu ma jedną z czterech wielkości: ikona, małe pole, duże pole albo cała wolna szerokość. Miejsce i wielkość wybierasz w koło zębate > **Układ strony**; są tam też **Ustawienia wyszukiwarki**, czyli wyszukiwarka, podpowiedzi i miejsce otwierania wyników. **Ctrl+K** (na Macu **⌘K**) przenosi do szukania. Ikona w polu należy do wybranej wyszukiwarki.

Gdy dodajesz skrót lub zakładkę, SPDpage szuka ikony po nazwie, po tytule strony, a w ostateczności bierze obrazek, który strona pokazuje na karcie przeglądarki. Około 4900 ikon aplikacji jest w obrazie, więc działają bez internetu.

Zmiany są tylko podglądem, dopóki nie naciśniesz **Zapisz** przy zmienionym ustawieniu; zamknięcie panelu bez zapisu przywraca poprzedni wygląd. Zapis obowiązuje na wszystkich urządzeniach i wymaga hasła edycji, które wybierasz raz, w tym samym panelu. Jeśli włączone jest logowanie samego Homepage (`HOMEPAGE_AUTH_ENABLED`), wystarcza ono i hasło edycji nie jest potrzebne. **Zmień hasło** jest w koło zębate > **Język i dostęp**; pyta o obecne hasło i wylogowuje pozostałe przeglądarki. Gdy zapomnisz hasła, usuń `config/spdpage/edit-access.json` i od razu wybierz nowe: do tego czasu może je ustawić każdy, kto otworzy stronę.

**Skalowanie** w koło zębate > **Układ strony** powiększa lub zmniejsza całą stronę, jak w Windows. W wąskich oknach jest ograniczone, a telefony zachowują własną wielkość. **Zegar** w koło zębate > **Język i dostęp** ustawia 12 albo 24 godziny dla każdej godziny na stronie.

**Znaczniki działania na kaflach** pokazują, czy aplikacja odpowiada: zielona lub czerwona kropka, czas odpowiedzi albo nic. Kafel bez własnej kontroli (`ping`, `siteMonitor`, Docker) jest sprawdzany pod swoim linkiem, raz na minutę, gdy strona jest otwarta. Szary kolor oznacza, że kontener nie zna tej nazwy; podaj mu serwer DNS, który zna Twoje lokalne nazwy (`dns:` w pliku compose).

Pierwszy wygląd można też ustawić z góry w `settings.yaml`. Wybór zapisany w panelu ma pierwszeństwo.

```yaml
spdpage:
  theme: orbit # nebula, orbit, glass, classic albo nazwa folderu własnego motywu
  wallpaper: theme # theme, config, none albo builtin:nebula, planet, eclipse, dawn
  blur: 16 # 0-40
  dim: 15 # 0-80
  icons: glass # glass, flat, color
  layout: rows # rows, columns
  bookmarks: above # above lub below (nad lub pod hostami, przyciski), bottom (klasycznie)
  hosts: panel # panel, classic (widgety resources i glances zostają w nagłówku)
```

Cała strona jest dostępna po polsku, angielsku, niemiecku, hiszpańsku, francusku i włosku: język wybierasz w koło zębate > **Język i dostęp**. W innych językach samo Homepage tłumaczy jego społeczność, a teksty dodane przez SPDpage są po angielsku.

Widget `greeting` nie powtarza się w wierszu nagłówka: nad nim stoi nazwa strony, a powitanie z innym tekstem jest obok tej nazwy.

## Pierwsze uruchomienie i import

Na pustej stronie sam otwiera się kreator: język i hasło edycji, pliki dotychczasowego Homepage, wygląd, ten komputer i pierwsze skróty. Każdy krok można pominąć. Otworzysz go ponownie w koło zębate > **Kreator i import**, a `SPDPAGE_NO_WIZARD=1` sprawia, że nie otwiera się sam.

**Import z Homepage** w tym samym miejscu bierze pliki wybrane na Twoim komputerze. **Zastąp moje** wstawia je zamiast obecnych; **Dodaj brakujące** bierze tylko kafle i zakładki, których tu jeszcze nie ma. Razem z plikami możesz wybrać obrazki, które są w nich wymienione; trafiają do `config/spdpage/icons/`. Potem widzisz, których zmiennych (`HOMEPAGE_VAR_...`) i obrazków jeszcze brakuje. Jedno kliknięcie cofa cały import.

## Porządkowanie zakładek

Wszystko o zakładkach jest w **Edytuj > Zakładki**: dodajesz link lub grupę, klikasz link, żeby go zmienić, wybierasz obok niego inną grupę albo zmieniasz nazwę i ikonę grupy.

**Uporządkuj zakładki** w tym samym miejscu proponuje grupy według przeznaczenia linków. W grupie obok siebie stoją aplikacje, które robią to samo, alfabetycznie: Radarr i Sonarr, potem Plex i Jellyfin. Twoja grupa zostaje użyta, gdy pasuje jej nazwa albo gdy większość jej linków dotyczy tego samego; brakujące grupy są dodawane z ikoną. Linki, których SPDpage nie zna, zostają na miejscu, tak samo jak te przeniesione ręcznie, chyba że wybierzesz **Uporządkuj też te**. Każdy link możesz wysłać gdzie indziej, każdą grupę nazwać inaczej, a nic się nie zapisze bez Twojej zgody. Grupy bez ikony dostają taką, która pasuje do nazwy lub linków; Twoje ikony zostają. Lista około 1300 aplikacji i stron jest częścią SPDpage, więc Twoje linki nie są nigdzie wysyłane.

## Edycja w przeglądarce

**Edytuj** (ołówek w stopce) otwiera edytor. Kliknij kafel, żeby go zmienić, albo użyj listy, żeby dodawać, przenosić i usuwać skróty, sekcje, zakładki, hosty i widgety nagłówka. Formularz zna opcje widgetów z Homepage; całą resztę wpiszesz w **Więcej opcji (YAML)**. **Pliki konfiguracji** w kole zębatym pozwalają edytować cały plik.

- Edytor otwiera się przy krawędzi strony. Przeciągnij go za nagłówek, żeby zrobić z niego okno, albo do lewej lub prawej krawędzi, żeby go tam przypiąć.
- Kafle i sekcje przenosisz, przeciągając, także między sekcjami. Na telefonie najpierw przytrzymaj chwilę.
- Zmiany trafiają do tych samych plików YAML, których używa Homepage. Komentarze zostają, odstępy mogą zostać wyrównane.
- Zapisane hasła i klucze API nigdy nie są wysyłane do przeglądarki. `{{HOMEPAGE_VAR_...}}` zostaje bez zmian.
- **Cofnij ostatnią zmianę** cofa się przez ostatnie 50 zapisów. Wcześniejsze wersje, razem z kluczami, są w `config/spdpage/history/`, a odczyta je tylko użytkownik kontenera.
- **Ustawienia strony**, w kole zębatym obok **Plików konfiguracji** i **Kopii zapasowej**, obejmują opcje z `settings.yaml`: nazwę, język, sposób otwierania linków, zwijanie sekcji i inne.
- **Widgety nagłówka** mają formularz dla każdego rodzaju, np. pogody i zegara. Przy pogodzie wpisz miasto i wybierz je z listy; nazwy pochodzą z Open-Meteo, więc do tego szukania potrzebny jest internet. Pogoda z Open-Meteo nie wymaga klucza. Gdy klucz jest potrzebny, formularz prowadzi do strony, która go wydaje.
- Każdy widget nagłówka stoi po lewej, na środku albo po prawej stronie wiersza, w wybranej kolejności. W `widgets.yaml` to `side: left`, `center` lub `right`.
- **Link** w nagłówku (w Homepage widget `logo`) ma nazwę, adres i ikonę wybieraną tak jak przy skrócie. Dla strony internetowej brany jest jej własny obrazek.
- Wiele widgetów pokazuje, skąd wziąć klucz API.
- Usług znalezionych przez etykiety Dockera lub Kubernetes nie ma w plikach, więc zmieniasz je tam, gdzie są zdefiniowane.

## Hosty

Panel u góry pokazuje procesor, obciążenie, wolną i całą pamięć, temperaturę, czas pracy oraz zajęte i całe miejsce na każdym dysku. Bez pliku `hosts.yaml` korzysta z wpisów `resources` i `glances` z `widgets.yaml`.

### Do 10 hostów

Każdy host jest zawsze widoczny albo czeka pod przyciskiem **Pozostałe hosty**: **Edytuj > Hosty i dyski**, otwórz host i wybierz **Na stronie**. W `hosts.yaml` to `folded: true`.

### Dodaj drugi host

**Przez Beszel**, jeśli już pilnuje tej maszyny, nic nie trzeba instalować:

1. W SPDpage otwórz **Edytuj > Hosty i dyski**. Jeśli widzisz **Zmień te hosty**, naciśnij to najpierw.
2. Naciśnij **Dodaj host** i wybierz **Beszel**.
3. Wpisz adres huba Beszela, swój login i hasło do Beszela oraz nazwę systemu taką, jaką pokazuje Beszel.
4. Pole **Dyski** zostaw puste, żeby zobaczyć wszystkie dyski znane Beszelowi, i zapisz. Dysk, którego tu brakuje, trzeba najpierw dodać do agenta Beszela: **Brakuje dysku?** w tym samym formularzu ma linie do skopiowania.

Gdy host nie odpowiada, jego panel mówi dlaczego. Konto, które loguje się do Beszela tylko przez GitHub lub Google, nie ma hasła, więc SPDpage go nie użyje: utwórz w Beszelu użytkownika z hasłem i udostępnij mu ten system.

**Przez Glances**, uruchom na drugiej maszynie:

```bash
docker run -d --name glances --restart unless-stopped \
  --network host --pid host \
  -v /:/rootfs:ro \
  -e GLANCES_OPT="-w" \
  nicolargo/glances:latest
```

Potem dodaj host typu **Glances** z adresem `http://IP-MASZYNY:61208`. Pole **Dyski** na początku zostaw puste. Gdy pojawią się dyski, wypisz tylko te, które chcesz, po jednym w linii, jeśli chcesz z nazwą, np. `/rootfs/mnt/usb = Kopie`. Glances pokazuje dane systemu każdemu, kto dosięgnie tego portu, więc nie otwieraj go na internet.

To samo w `hosts.yaml`:

```yaml
- NAS:
    type: local
    disks:
      - /
      - path: /mnt/data
        name: Filmy
- Mini PC:
    type: beszel # albo glances
    url: http://192.168.1.10:8090
    username: me@example.com
    password: "{{HOMEPAGE_VAR_BESZEL}}"
    system: minipc
    warnTemperature: 80 # domyślnie 90
    warnDisk: 90 # domyślnie 85
```

**Edytuj > Hosty i dyski > Miejsce na dyskach** wybiera miejsce zajęte albo wolne z całości; procent zawsze oznacza część zajętą.

### Wykresy

Naciśnij nazwę hosta, żeby zobaczyć jego procesor, pamięć i temperaturę z ostatnich 24 godzin. SPDpage zbiera odczyty samo, co minutę, i trzyma średnie z pięciu minut, więc wykresy zapełniają się od pierwszego uruchomienia. Otwarte wykresy zostają otwarte w tej przeglądarce, dopóki ich nie zamkniesz.

**Edytuj > Hosty i dyski > Wykresy** wybiera dla wszystkich hostów ostatnie 24 godziny albo widok na żywo. Wykres na żywo pokazuje 60 punktów, więc jego czas zależy od odświeżania: ostatnia minuta przy każdej sekundzie, ostatnie dziesięć minut przy każdych dziesięciu. Rysuje się tak często, jak wybierzesz w **Odświeżanie odczytów** (co 2 sekundy przy ustawieniu zwykłym). Odczyty na żywo pochodzą z tej maszyny, z Glances albo z Beszela, którego hub i agent muszą mieć wersję 0.13 lub nowszą. Są zbierane tylko wtedy, gdy ktoś na nie patrzy. Beszel wysyła je tylko zwykłym kontom, którym udostępniono system, a nie kontu superużytkownika, które nie ma obok siebie zwykłego.

### Stan dysków i powiadomienia

Oba opisuje strona [Dodane integracje](integrations.pl.md): [stan dysków (SMART)](integrations.pl.md#stan-dysków-smart) i [powiadomienia](integrations.pl.md#powiadomienia) przez ntfy, Discorda i Telegrama.

## Notatki

**Edytuj > Notatki** dodaje notatki do strony. Tworzą osobną sekcję, z przełącznikiem jak inne; przeciągnij ją albo wybierz jej miejsce w tym samym formularzu. Linia zaczynająca się od `- [ ]` dostaje pole do odhaczenia prosto na stronie, a adresy stają się linkami. Przeczyta je każdy, kto może otworzyć stronę; zmiana i odhaczanie wymagają hasła edycji. Są w `config/spdpage/notes.json` i wchodzą do kopii zapasowej.

## Kopia zapasowa

**Kopia zapasowa** w kole zębatym robi jeden plik ZIP z plikami YAML, `custom.css`, `custom.js`, motywami, tapetami i Twoimi plikami z `/app/public/icons` i `/app/public/images`. Hasła i klucze API są pomijane, chyba że je zaznaczysz; wtedy są szyfrowane (AES-256-GCM) wybranym hasłem. Przywracanie najpierw pokazuje, co się zmieni, i można je cofnąć. Klucz, którego nie ma w kopii, zostaje z obecnej konfiguracji, jeśli jest w niej ten sam wpis.

**Automatyczna kopia** w tym samym miejscu jest wyłączona, dopóki jej nie włączysz. Wybierz codziennie albo dzień tygodnia, godzinę, liczbę zachowywanych kopii (starsze są usuwane) i, jeśli mają być w niej klucze, hasło. Kopie są w `config/spdpage/backups/`, a z listy można je pobrać, przywrócić lub usunąć. Leżą na tym samym dysku co ustawienia, więc co jakiś czas pobierz jedną albo dołącz ten folder do kopii całego serwera.

## Na telefonie

Koło zębate > **Na telefonie** pokazuje kod do zeskanowania i kroki dla każdego telefonu. Zobacz [SPDpage na telefonie](phone.pl.md).

## Własny motyw

**Bez plików:** koło zębate > **Motyw i tapeta** > **Edytor motywów**. Zacznij od dowolnego motywu, wybierz pięć kolorów, przezroczystość, rogi i tapetę, a strona od razu pokaże każdą zmianę. Motyw zapisuje się jako folder w `config/themes/`, wchodzi do kopii zapasowej, a później można go zmienić lub usunąć.

**Z plików:**

Utwórz `config/themes/moj-motyw/`, a w nim:

- `theme.css`: kolory. Skopiuj `public/spdpage/themes/nebula/theme.css` i zmień wartości.
- `theme.json`: `{ "name": "Mój motyw", "mode": "dark", "wallpaper": "background.webp" }`. `mode` to `dark` (ciemny) lub `light` (jasny). `wallpaper` to plik w tym samym folderze albo nazwa wbudowanej tapety, np. `planet`.
- `icons/` (nieobowiązkowo): jednokolorowe pliki SVG nazwane jak aplikacja, np. `plex.svg`.

Motyw pojawi się w panelu po odświeżeniu strony.

## O SPDpage

**Ustawienia > O SPDpage** pokazuje wersję, maszynę, system i kontener oraz sprawdza, czy jest nowsze wydanie. **Skopiuj informacje** przygotowuje je do zgłoszenia błędu. Szczegóły maszyny widać dopiero po podaniu hasła edycji.

## Pliki, które zapisuje SPDpage

Wszystko jest w `config/spdpage/`: `appearance.json`, `edit-access.json` (skrót hasła), `alerts.json`, `notes.json`, `metrics.json` (wykresy), `icons/` (obrazki stron z linków), `wallpapers/`, `backups/` i `history/`. Edytor zapisuje też pliki YAML, `custom.css` i `custom.js`.
