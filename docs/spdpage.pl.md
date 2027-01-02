[English](spdpage.md) | **Polski**

# Instrukcja SPDpage

SPDpage czyta tę samą konfigurację co Homepage 2.11. Żeby przejść, zmień tylko linię `image` w pliku compose. Folder `/app/config`, port 3000 i wszystkie zmienne `HOMEPAGE_*` zostają bez zmian; `SPDPAGE_*` też działają. Twoje pliki YAML zmieniają się tylko wtedy, gdy edytujesz je w przeglądarce.

## Wygląd

Otwórz **Ustawienia** kołem zębatym w stopce i wybierz motyw, tapetę, rozmycie szkła, styl ikon i układ sekcji. **Klasyczny** przywraca oryginalny wygląd Homepage, razem z `background`, `theme` i `color` z `settings.yaml`.

Wbudowane motywy:

<!-- from the program: themes -->

- **Nebula** (ciemny)
- **Orbit** (ciemny)
- **Aurora** (ciemny)
- **Glass** (jasny)
- **Sahara** (jasny)

<!-- end -->

Motyw ustawia też swoją tapetę. Potem tapetę, rozmycie, przygaszenie i styl ikon można dowolnie mieszać. Tapetę wgrasz z pliku albo pobierzesz z linku; zapisanie nowej własnej usuwa poprzednią. **Moje style** zapamiętują obecny wygląd pod nazwą i przywracają go jednym kliknięciem; wybrany styl można po zmianie nadpisać.

Ikony w swoich kolorach mają wersję na ciemne i na jasne motywy, więc czarne logo nie ginie na ciemnym tle. Dla własnych obrazków i ikon pobranych ze stron SPDpage przygotowuje w przeglądarce warianty kontrastowe do wyświetlenia, jeśli to możliwe. Gdy nie można odczytać obrazu, stosuje kontrastowy kontur. Oryginał i zapisany adres ikony pozostają bez zmian.

Wygląd linków ustawisz w **Edytuj > Zakładki**, pod listą grup:

- **Gdzie pokazać linki** ma trzy możliwości: przyciski z listą nad hostami, te same przyciski pod hostami albo klasyczne grupy na dole strony.
- Wszystkie przyciski są tak szerokie jak najszerszy z nich, a **Wyrównanie przycisków** ustawia je po lewej, na środku albo po prawej.
- W **Menu Zakładek** wszystkie linki są pod jednym przyciskiem. Jego własne ustawienia na tej samej stronie decydują, czy się rozwija, czy otwiera jako okno, i dają mu osobną kolejność. W trybie menu opcje położenia używają liczby pojedynczej „jako przycisk”; każda grupa ma zwarty nagłówek ze strzałkami zmiany kolejności po prawej, separatorem, licznikiem i rozwijaną listą.
- **Nazwy linków** pozwalają pokazać same ikony, także na listach, które otwierają się z przycisków.

**Wyszukiwarka** ma jedno miejsce, wśród widgetów nagłówka albo obok nazwy strony, i można ją też wyłączyć. W obu miejscach ma jedną z czterech wielkości: ikona, małe pole, duże pole albo cała wolna szerokość. Miejsce i wielkość wybierasz w kole zębatym > **Układ strony**; są tam też **Ustawienia wyszukiwarki**, czyli wyszukiwarka, podpowiedzi i miejsce otwierania wyników. **Ctrl+K** (na Macu **⌘K**) przenosi do szukania. Ikona w polu należy do wybranej wyszukiwarki.

Gdy dodajesz skrót lub zakładkę, SPDpage szuka ikony po nazwie, po tytule strony, a w ostateczności bierze obrazek, który strona pokazuje na karcie przeglądarki. Około 4900 ikon aplikacji jest w obrazie, więc działają bez internetu.

Zmiany są tylko podglądem, dopóki nie naciśniesz **Zapisz** przy zmienionym ustawieniu; zamknięcie panelu bez zapisu przywraca poprzedni wygląd. Po zapisaniu zostaje **Cofnij**, które przywraca stan sprzed zapisu. Zapis obowiązuje na wszystkich urządzeniach i wymaga hasła edycji. Przy pierwszym użyciu panel prosi o jednorazowy kod konfiguracji. Po otwarciu panelu odczytaj go lokalnie na hoście poleceniem `docker exec spdpage cat /app/config/spdpage/setup-code` (podaj nazwę swojego kontenera). Kod nie jest dostępny przez API i po udanej konfiguracji znika. Wpisz kod i wybierz hasło co najmniej ośmioznakowe. Poza Dockerem odczytaj plik `spdpage/setup-code` w katalogu konfiguracji Homepage; istniejące hasła i sesje edycji działają bez zmian. Jeśli włączone jest logowanie samego Homepage (`HOMEPAGE_AUTH_ENABLED`), wystarcza ono i hasło edycji nie jest potrzebne. **Zmień hasło** jest w kole zębatym > **Język i dostęp**; pyta o obecne hasło i wylogowuje pozostałe przeglądarki. Gdy zapomnisz hasła, usuń na serwerze oba pliki `config/spdpage/edit-access.json` i `config/spdpage/setup-code`, odśwież panel konfiguracji i odczytaj nowy kod lokalnie przed wybraniem hasła. Nie udostępniaj kodu. Jeśli nie można utworzyć pliku z kodem lub jest uszkodzony, sprawdź uprawnienia trwałego katalogu konfiguracji, usuń wyłącznie nieprawidłowy plik setup-code i odśwież panel.

**Skalowanie** w kole zębatym > **Układ strony** powiększa lub zmniejsza całą stronę, jak w Windows. W wąskich oknach jest ograniczone, a telefony zachowują własną wielkość. **Zegar** w kole zębatym > **Język i dostęp** ustawia 12 albo 24 godziny dla każdej godziny na stronie.

**Znaczniki działania na kaflach** pokazują, czy aplikacja odpowiada: zielona lub czerwona kropka, czas odpowiedzi albo nic. Kafel bez własnej kontroli (`ping`, `siteMonitor`, Docker) jest sprawdzany pod swoim linkiem, raz na minutę, gdy strona jest otwarta. Szary kolor oznacza, że kontener nie zna tej nazwy; podaj mu serwer DNS, który zna Twoje lokalne nazwy (`dns:` w pliku compose).

Pierwszy wygląd można też ustawić z góry w `settings.yaml`. Wybór zapisany w panelu ma pierwszeństwo.

<!-- from the program: example -->

```yaml
spdpage:
  theme: orbit # nebula, orbit, aurora, glass, sahara, classic, nazwa folderu własnego motywu
  wallpaper: theme # theme, config, none, builtin:nebula, builtin:planet, builtin:aurora, builtin:eclipse, builtin:dawn, builtin:sahara
  blur: 16 # 0-40
  dim: 15 # 0-80
  icons: glass # color, tile, glass, flat, tint
  layout: rows # rows, columns
  bookmarks: above # above, below, bottom
  hosts: panel # panel, classic
```

<!-- end -->

Cała strona jest dostępna po polsku, angielsku, niemiecku, hiszpańsku, francusku i włosku: język wybierasz w kole zębatym > **Język i dostęp**. W innych językach samo Homepage tłumaczy jego społeczność, a teksty dodane przez SPDpage są po angielsku.

Widget `greeting` nie powtarza się w wierszu nagłówka: nad nim stoi nazwa strony, a powitanie z innym tekstem jest obok tej nazwy.

## Wszystkie ustawienia

Nazwy i możliwości dokładnie takie jak w programie, z nazwą każdego ustawienia w `appearance.json` i `settings.yaml` oraz tym, co jest ustawione na początku.

<!-- from the program: settings -->

### Koło zębate > Motyw i tapeta

- **Motyw** (`theme`). Kolory i kształty całej strony, razem z tapetą. Do wyboru: Nebula `nebula`, Orbit `orbit`, Aurora `aurora`, Glass `glass`, Sahara `sahara`, Klasyczny `classic`. Na początku: Nebula.
- **Tapeta** (`wallpaper`). Do wyboru: Zgodna z motywem `theme`, Mgławica `builtin:nebula`, Planeta `builtin:planet`, Zorza `builtin:aurora`, Zaćmienie `builtin:eclipse`, Świt `builtin:dawn`, Pustynia `builtin:sahara`, Bez tapety `none`. Na początku: Zgodna z motywem.
- **Rozmycie szkła** (`blur`). Jak mocno tapeta prześwituje przez panele. Od 0 do 40. Na początku: 16.
- **Przygaszenie tapety** (`dim`). Ułatwia czytanie tekstu na stronie. Od 0% do 80%. Na początku: 15%.
- **Ikony** (`icons`). Wygląd ikon aplikacji. Do wyboru: Standardowe `color`, Standardowe na szkle `tile`, Białe na szkle `glass`, Białe `flat`, W kolorze motywu `tint`. Na początku: Standardowe.

### Koło zębate > Układ strony

- **Skalowanie** (`scale`). Wielkość całej strony: tekstu, kafli i paneli. Na telefonie strona zachowuje własny rozmiar. Od 80% do 150%. Na początku: 100%.
- **Sekcje** (`layout`). Poziome: jedna pod drugą, na całą szerokość. Pionowe: kolumny obok siebie. Do wyboru: Poziome `rows`, Pionowe `columns`. Na początku: Poziome.
- **Kafle w sekcji** (`tiles`). Czy kafle rozciągają się do krawędzi. Do wyboru: Wypełnij całą szerokość `fill`, Równa szerokość `even`. Na początku: Wypełnij całą szerokość.
- **Znaczniki działania na kaflach** (`status`). Zielony: aplikacja odpowiada, czerwony: nie, szary: nie da się sprawdzić. Do wyboru: Ukryj `hide`, Kropka `dot`, Czas odpowiedzi `time`. Na początku: Kropka.
- **Znacznik danych widgetu** (`apiState`). Czy widget dostaje dane z aplikacji: klucz i API. Mają go Portainer, Sonarr, Radarr, Lidarr, Seerr i PlayStation. Do wyboru: Tylko przy problemie `problems`, Zawsze `always`, Nigdy `never`. Na początku: Tylko przy problemie.
- **Podgląd kafla** (`preview`). Cały kafel z historią, w oknie o jego szerokości. Na telefonie otwiera się dotknięciem. Do wyboru: Wyłączony `off`, Po kliknięciu `click`, Po najechaniu `hover`. Na początku: Po kliknięciu.
- **Dostępność** (`uptime`). Kwadraciki na kaflach z widgetem: każdy to jedno sprawdzenie. Serwer sprawdza też przy zamkniętej stronie. Do wyboru: Pokaż `show`, Ukryj `hide`. Na początku: Pokaż.
- **Wyszukiwarka** (`searchPlace`). Tylko w jednym miejscu: obok nazwy strony albo w pasku pod nią. Do wyboru: Widgety nagłówka `row`, Obok nazwy strony `name`, Brak `off`. Na początku: Widgety nagłówka.
- **Wielkość wyszukiwarki** (`searchSize`). Sama ikona albo pole ze skrótem i ikoną wybranej wyszukiwarki. Do wyboru: Ikona `icon`, Małe pole `short`, Duże pole `large`, Cała szerokość `fill`. Na początku: Cała szerokość.
- **Hosty** (`hosts`). Panel z wykresami albo widżety z oryginalnego Homepage. Do wyboru: Panel `panel`, Klasyczny `classic`. Na początku: Panel.

### Koło zębate > Język i dostęp

- **Zegar** (`clock`). Dla każdej godziny na stronie: zegara, wykresów, kalendarza i kopii. Do wyboru: Automatycznie `auto`, 24 godziny `24`, 12 godzin `12`. Na początku: Automatycznie.

### Koło zębate > Ustawienia powiadomień

- **Wymaga uwagi** (`attention`). Świecący znak u góry strony, gdy kafel, host lub dysk ma problem; kliknięcie rozwija listę. Do wyboru: Pokaż `show`, Ukryj `hide`. Na początku: Pokaż.
- **Od ostatniej wizyty** (`news`). Co się działo, gdy Cię nie było, na drugiej stronie powiadomień. Do wyboru: Pokaż `show`, Ukryj `hide`. Na początku: Pokaż.

### Koło zębate > Aktualizacje aplikacji

- **Informuj o nowszych wersjach** (`updates`). Znaczek na kaflu, gdy Dozzle znajdzie nowszy obraz. SPDpage tylko powiadamia: kliknięcie otwiera kontener w Dozzle i tam go aktualizujesz. Do wyboru: Pokaż `show`, Ukryj `hide`. Na początku: Pokaż.

### Edytuj > Ustawienia Zakładek

- **Gdzie pokazać linki** (`bookmarks`). Do wyboru: Nad hostami, jako przyciski `above`, Pod hostami, jako przyciski `below`, Klasycznie, na samym dole `bottom`. Na początku: Nad hostami, jako przyciski.
- **Wygląd przycisków z linkami** (`linksView`). Do wyboru: Małe kafle `small`, Duże kafle `large`, Menu Zakładek `single`. Na początku: Małe kafle.
- **Wyrównanie przycisków** (`linksAlign`). Do wyboru: Po lewej `left`, Na środku `center`, Po prawej `right`. Na początku: Po lewej.
- **Jak otwiera się menu** (`menuOpens`). Do wyboru: Rozwija się pod przyciskiem `drop`, Jako okno `window`. Na początku: Rozwija się pod przyciskiem.

### Koło zębate > Ustawienia strony > Globalne ustawienia wykresów

- **Wykresy** (`hostCharts`). Do wyboru: Ostatnie 24 godziny `day`, Na żywo `live`. Na początku: Ostatnie 24 godziny.
- **Odświeżanie odczytów** (`hostsEvery`). Dotyczy wszystkich wykresów SPDpage oraz odczytów hostów. Historia zależy od źródła danych. Krótszy interwał zwiększa obciążenie. Od 1 s do 10 s. Na początku: Zwykłe (Beszel raz na minutę). Włączone wykresy widgetów zbierają odczyty podczas działania dashboardu, także przy zamkniętym podglądzie; historia natywna pochodzi z danego narzędzia. Próbki lokalnej sesji nie są zapisywane po pełnym przeładowaniu dashboardu.

### Edytuj > Hosty i dyski

- **Miejsce na dyskach** (`diskSpace`). Do wyboru: Zajęte z całości `used`, Wolne z całości `free`. Na początku: Zajęte z całości.

<!-- end -->

## Pierwsze uruchomienie i import

Na pustej stronie sam otwiera się kreator: język i hasło edycji, pliki dotychczasowego Homepage, wygląd, ten komputer i pierwsze skróty. Każdy krok można pominąć. Otworzysz go ponownie w kole zębatym > **Kreator i import**, a `SPDPAGE_NO_WIZARD=1` sprawia, że nie otwiera się sam.

**Import z Homepage** w tym samym miejscu bierze pliki wybrane na Twoim komputerze. **Zastąp moje** wstawia je zamiast obecnych; **Dodaj brakujące** bierze tylko kafle i zakładki, których tu jeszcze nie ma. Razem z plikami możesz wybrać obrazki, które są w nich wymienione; trafiają do `config/spdpage/icons/`. Potem widzisz, których zmiennych (`HOMEPAGE_VAR_...`) i obrazków jeszcze brakuje. Jedno kliknięcie cofa cały import.

## Porządkowanie zakładek

Wszystko o zakładkach jest w **Edytuj > Zakładki**: dodajesz link lub grupę, klikasz link, żeby go zmienić, wybierasz obok niego inną grupę albo zmieniasz nazwę i ikonę grupy.

**Uporządkuj zakładki** w tym samym miejscu proponuje grupy według przeznaczenia linków. W grupie obok siebie stoją aplikacje, które robią to samo, alfabetycznie: Radarr i Sonarr, potem Plex i Jellyfin. Twoja grupa zostaje użyta, gdy pasuje jej nazwa albo gdy większość jej linków dotyczy tego samego; brakujące grupy są dodawane z ikoną. Linki, których SPDpage nie zna, zostają na miejscu, tak samo jak te przeniesione ręcznie, chyba że wybierzesz **Uporządkuj też te**. Każdy link możesz wysłać gdzie indziej, każdą grupę nazwać inaczej, a nic się nie zapisze bez Twojej zgody. Grupy bez ikony dostają taką, która pasuje do nazwy lub linków; Twoje ikony zostają. Lista około 1300 aplikacji i stron jest częścią SPDpage, więc Twoje linki nie są nigdzie wysyłane.

## Edycja w przeglądarce

**Edytuj** (ołówek w stopce) otwiera edytor. Kliknij kafel, żeby go zmienić, albo użyj listy, żeby dodawać, przenosić i usuwać skróty, sekcje, zakładki, hosty i widgety nagłówka. Formularz zna opcje widgetów z Homepage; całą resztę wpiszesz w **Więcej opcji (YAML)**. **Pliki konfiguracji** w kole zębatym pozwalają edytować cały plik.

- Na komputerze przeciągnij edytor lub ustawienia za nagłówek, żeby przesunąć okno. Przeciągnij je do lewej lub prawej krawędzi, żeby je przypiąć. Rozmiar odpiętego okna zmienisz, przeciągając boczną lub dolną krawędź albo dolny narożnik, tak jak w menu zakładek. Każdy panel osobno zapamiętuje przypiętą stronę lub rozmiar i pozycję odpiętego okna w przeglądarce, również po zamknięciu i ponownym otwarciu. Na telefonie panele pozostają pełnoekranowe i nie zmieniają zapisanej geometrii desktopowej.
- Kafle i sekcje przenosisz, przeciągając, także między sekcjami. Na telefonie najpierw przytrzymaj chwilę.
- Zmiany trafiają do tych samych plików YAML, których używa Homepage. Komentarze zostają, odstępy mogą zostać wyrównane.
- Zapisane hasła i klucze API nigdy nie są wysyłane do przeglądarki. `{{HOMEPAGE_VAR_...}}` zostaje bez zmian.
- **Cofnij ostatnią zmianę** cofa się przez ostatnie 50 zapisów. Wcześniejsze wersje, razem z kluczami, są w `config/spdpage/history/`, a odczyta je tylko użytkownik kontenera.
- Pole **Adres IP i port** przy zakładce i skrócie (do 29 grudnia 2026 „Komentarz prywatny”) widać tylko z odblokowaną edycją. W YAML-u nadal nazywa się `comment`, więc zapisane wartości zostają.
- **Ustawienia strony**, w kole zębatym obok **Plików konfiguracji** i **Kopii zapasowej**, obejmują opcje z `settings.yaml`: nazwę, język, sposób otwierania linków, zwijanie sekcji i inne.
- **Wyświetlanie Sekcji** ma trzy opcje: **Zwijane – z panelem przełączników** (domyślnie, przełączniki pod hostami i zwijanie nagłówkami), **Zwijane – bez panelu przełączników** (nagłówki nadal pozwalają zwijać sekcje, ale panel przełączników jest ukryty na komputerze i telefonie) oraz **Zawsze rozwinięte** (wszystkie widoczne sekcje są otwarte, bez możliwości ich zwijania nagłówkami). Przeglądarka zachowuje zapamiętane stany zwinięcia na wypadek powrotu do trybu zwijanego. Wybór korzysta z istniejącego `disableCollapse: true` dla opcji zawsze rozwiniętych i `hideSectionSwitches: true` dla samego ukrycia przełączników; w trybie domyślnym nie potrzeba żadnego z tych ustawień.
- **Widgety nagłówka** mają formularz dla każdego rodzaju, np. pogody i zegara. Przy pogodzie wpisz miasto i wybierz je z listy; nazwy pochodzą z Open-Meteo, więc do tego szukania potrzebny jest internet. Pogoda z Open-Meteo nie wymaga klucza. Gdy klucz jest potrzebny, formularz prowadzi do strony, która go wydaje.
- Każdy widget nagłówka stoi po lewej, na środku albo po prawej stronie wiersza, w wybranej kolejności. W `widgets.yaml` to `side: left`, `center` lub `right`.
- **Link** w nagłówku (w Homepage widget `logo`) ma nazwę, adres i ikonę wybieraną tak jak przy skrócie. Dla strony internetowej brany jest jej własny obrazek.
- Wiele widgetów pokazuje, skąd wziąć klucz API.
- **Wymaga uwagi:** gdy coś jest nie tak, u góry strony, po lewej stronie wyszukiwarki, pojawia się pomarańczowa ikona z łagodnie świecącym napisem; wyszukiwarka i przycisk zakładek zostają wtedy na swoim miejscu. Kliknięcie rozwija zasobnik jak w telefonie: kliknięcie pozycji prowadzi do kafla lub hosta, mały kosz obok ją usuwa, a kosz na dole czyści wszystko. Usunięta pozycja wraca dopiero wtedy, gdy problem minie i wystąpi ponownie albo gdy czeka więcej próśb; pamięta to przeglądarka. Aplikacje i hosty trafiają na listę dopiero wtedy, gdy nie działają bez przerwy przez czas ustawiony w **Koło zębate > Ustawienia powiadomień**: dowolna liczba od 1 do 60 minut, na początku 15. Ten sam czas obowiązuje w powiadomieniach zewnętrznych. Hosty są sprawdzane cały czas, a aplikacje przy otwartej stronie, co 5 minut. Dyski, SMART i prośby widać od razu. W **Koło zębate > Ustawienia powiadomień** wybierasz też **Kategorie powiadomień** (`attentionAbout`): skróty i kontenery, widgety, zablokowane pobierania, prośby, a dla hostów osobno: brak odpowiedzi, CPU, RAM, temperatura, zajętość dysków i SMART. Progi CPU i RAM są takie jak w powiadomieniach. Kafle w zwiniętych sekcjach nie są odczytywane, więc nie ma ich na liście. Strony dla domowników go nie mają.
- **Dostępność na kaflach:** każdy kafel z widgetem ma rząd kwadracików, po jednym na sprawdzenie: zielony działa, czerwony nie odpowiada, żółty ponawia próbę, szary nie ma danych. Serwer pyta także przy zamkniętej stronie, na początku co 60 sekund i bez ponowień, jak Uptime Kuma. Aplikacja jest pytana przez jej własną kontrolę (`siteMonitor` lub `ping`), bez niej pod swoim linkiem, a gdy kontener nie zna tej nazwy, pod adresem widgetu. Odpowiedź do 403 liczy się jako działanie. W **Koło zębate > Układ strony** kwadraciki można ukryć, co zatrzymuje też sprawdzanie, oraz ustawić odstęp (`uptimeEvery`, 20–3600 s), ponowienia przed awarią (`uptimeRetries`, 0–10), czas między nimi (`uptimeRetryEvery`, 20–3600 s) i czas czekania na odpowiedź (`uptimeTimeout`, 1–120 s).
- **Podgląd kafla:** kafel pokazuje wszystkie włączone liczby, a jego okno resztę: dostępność z ostatniej doby i tygodnia, liczby, pełne listy, nowszą wersję i ostatnie przerwy. Okno ma szerokość kafla, mieści się na ekranie i się przewija. W **Koło zębate > Układ strony** wybierasz, czy otwiera się po kliknięciu, po najechaniu, czy wcale. Kafel **rozszerzony** ma listy i obrazki także na pulpicie. Kliknięcie nazwy nadal otwiera aplikację.
- **Nowsze wersje:** znaczek na kaflu, gdy Dozzle znajdzie nowszy obraz jego kontenera. SPDpage tylko powiadamia: kliknięcie znaczka albo wpisu w powiadomieniach otwiera kontener w Dozzle i tam go aktualizujesz. Jedynym źródłem jest kafel z widgetem Dozzle. W **Koło zębate > Aktualizacje aplikacji** są: wyłącznik, adres, do którego prowadzi kliknięcie (`dozzleLink`; puste oznacza link z kafla Dozzle), stan Dozzle z przyciskiem **Sprawdź teraz** i kontener każdego kafla (`updatesOf`). Kafel sam dostaje kontener wskazany w skrócie (`container`) albo jedyny o tej samej nazwie lub rodzaju; gdy to nie jest pewne, znaczka nie ma, dopóki nie wybierzesz kontenera. Dozzle pyta o nowsze obrazy najwyżej raz na godzinę, a po aktualizacji znaczek znika w ciągu około 10 minut.
- **Od ostatniej wizyty:** nowe odcinki, filmy i albumy, zakończone przerwy aplikacji od 2 minut, dyski, których zajętość zmieniła się o co najmniej 0,5%, i nowsze wersje. Stoi na drugiej stronie powiadomień, przesuwanej palcem lub nazwami u góry, i nigdy nie jest liczone jako „Wymaga uwagi”. Wizyta kończy się po 30 minutach bez strony na ekranie, a każda przeglądarka pamięta swoją. Wyłącznik i kategorie (`newsAbout`) są w **Koło zębate > Ustawienia powiadomień**.
- **Ctrl+K** znajduje aplikacje, zakładki, hosty i ustawienia, także bez polskich znaków. Enter na ustawieniu otwiera jego stronę i je zaznacza.
- Kafle Plex, Jellyfin, Emby, qBittorrent, Immich, Portainer, Sonarr, Radarr, Lidarr i Seerr mają drugi wygląd, włączany w formularzu skrótu: **Rozszerzony: listy i obrazki na kaflu**. Gdy jest wyłączony, listy czekają w podglądzie. Kafle gier, Dozzle i RustDesk mają ten sam przełącznik, na początku włączony. Co pokazuje każdy z nich, opisuje [spis dodanych widgetów](added-widgets/README.pl.md).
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

## Strony dla domowników

**Ustawienia > Strony dla domowników** tworzy proste strony pod własnymi adresami, np. `/dom`, z dużymi kaflami, zegarem, pogodą i wyszukiwarką. Każda ma swój motyw i tapetę. Jak wybrać, co pokazują, opisują [Dodane integracje](integrations.pl.md#strony-dla-domowników).

Wybór motywu w nagłówku strony domownika zmienia wyłącznie motyw tej strony. Wybór jest zapisywany na serwerze i obowiązuje na każdym urządzeniu; osobno wybrana tapeta pozostaje bez zmian. Nie wymaga dostępu do ogólnych ustawień ani edytora. Każdy, kto ma dostęp do strony, może zmienić jej motyw.

W ustawieniach zapisanej strony domownika przycisk **Pobierz instalator skrótu na pulpit Windows** pobiera czytelny plik .cmd prowadzący do tej strony pod używanym adresem SPDpage. Przenieś go do domownika i uruchom na jego koncie w Windows, bez uprawnień administratora. Instalator korzysta z rzeczywistego katalogu pulpitu (również przekierowanego), tworzy skrót .url do domyślnej przeglądarki i pozostawia bez zmian istniejący pasujący skrót lub obcy plik o tej samej nazwie. Użyj adresu osiągalnego z komputera domownika.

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

Wszystko jest w `config/spdpage/`:

<!-- from the program: files -->

- `appearance.json`: wygląd i układ
- `edit-access.json`: skrót hasła edycji
- `setup-code`: jednorazowy lokalny kod konfiguracji (usuwany po ustawieniu hasła edycji)
- `alerts.json`: powiadomienia
- `discovery-settings.json`: ustawienia wykrywania aplikacji
- `discovery-state.json`: historia wykrywania, decyzje i archiwum odzyskiwania
- `alerts-state.json`: co już zostało zgłoszone
- `pages.json`: strony dla domowników
- `auto-backup.json`: kiedy kopia robi się sama
- `metrics.json`: pomiary do wykresów
- `uptime.json`: dostępność aplikacji i ich przerwy
- `updates.json`: znalezione nowsze wersje
- `news.json`: przerwy hostów i zajętość dysków
- `icons/`: obrazki stron z linków i te z importu
- `wallpapers/`: własne tapety
- `backups/`: kopie zrobione automatycznie
- `history/`: wcześniejsze wersje plików

Edytor zapisuje też pliki YAML, `custom.css` i `custom.js`. Własne motywy są w `config/themes/`.

<!-- end -->

## Wykrywanie z Caddy

**Automatyzacja wymaga prawa odczytu pliku JSON przez użytkownika procesu SPDpage.** Opcja `:ro` blokuje zapis przez kontener. Uprawnienia do odczytu nadajesz na hoście. Wybierz jeden z poniższych wariantów. Nie udostępniaj pulpitowi administracyjnego API ani gniazda Caddy.

### Jeden kontener SPDpage i plik Caddy

Jeżeli Caddy zapisuje aktywną konfigurację w `autosave.json`, możesz podłączyć ten plik bez dodatkowego kontenera. **Każdy proces o uprawnionym UID z dostępem do ścieżki będzie mógł przeczytać całą konfigurację, w tym ewentualne sekrety.** Jeśli nie możesz udostępnić jej w całości, wybierz przefiltrowany eksport.

Do istniejącej usługi SPDpage w Compose dodaj zmienną i montowanie. Zastąp przykładową ścieżkę rzeczywistym plikiem na hoście. Plik musi istnieć przed odtworzeniem kontenera.

```yaml
services:
  spdpage:
    environment:
      SPDPAGE_CADDY_CONFIG: /run/caddy/autosave.json
    volumes:
      - /srv/example/caddy/autosave.json:/run/caddy/autosave.json:ro
```

Po odtworzeniu kontenera sprawdź UID i GID procesu `next-server` poleceniem `sudo docker top spdpage -eo pid,uid,gid,comm`. Jeśli skan zgłasza brak uprawnień, w Linuksie z obsługą ACL nadaj odczyt tylko temu użytkownikowi. Poniżej przykład dla UID i GID `1000` bez mapowania identyfikatorów. Przy mapowaniu UID użyj w `setfacl` identyfikatora z hosta, a w `docker exec` identyfikatorów wewnątrz kontenera. Dopasuj też nazwę kontenera i ścieżkę.

```sh
sudo setfacl -m u:1000:r-- /srv/example/caddy/autosave.json
sudo getfacl -cn /srv/example/caddy/autosave.json
sudo docker exec --user 1000:1000 spdpage sh -c 'node /app/scripts/caddy-export.mjs --input "$SPDPAGE_CADDY_CONFIG" --check'
```

Test wyświetla liczniki bez treści konfiguracji. W **Ustawienia → Automatyzacja** włącz skanowanie, zapisz i wybierz **Skanuj teraz**. Sprawdź najnowszy wpis w historii. Przy `complete: false` pozostaw czyszczenie wyłączone.

Zmiany przez CaddyUI trafiają do API Caddy. Zwykłe nadpisanie zawartości zachowuje ACL. Jeśli plik zostanie zastąpiony nowym, sprawdź prawa ponownie, w razie potrzeby przywróć ACL i odtwórz kontener SPDpage, bo montowanie pojedynczego pliku może nadal wskazywać starą wersję.

### Przefiltrowany eksport

Podłącz osobny katalog tylko do odczytu (np. `/srv/example/export:/run/spdpage:ro`) i ustaw `SPDPAGE_CADDY_CONFIG=/run/spdpage/caddy.json`. Podłączenie katalogu pozwala zobaczyć plik po atomowej podmianie. Zapis przyznaj wyłącznie eksporterowi, a odczyt pulpitowi przez właściciela lub grupę pliku (tryb 0640). Między maszynami przesyłaj bezpiecznym kanałem tylko przefiltrowany plik, zachowując znaczniki czasu w jego treści.

Opcjonalny eksporter działa z Node.js 24 w głównym katalogu repozytorium lub w obrazie odpowiedniej wersji SPDpage. Wybierz **jeden** przykład, dostosuj ścieżki i port. Najpierw utwórz katalog docelowy. Opcja `--check` zamiast `--dir ... --watch` wyświetla tylko liczniki.

```sh
node scripts/caddy-export.mjs --api http://127.0.0.1:2019 --dir /srv/example/export --watch
node scripts/caddy-export.mjs --socket /run/example/admin.sock --dir /srv/example/export --watch
caddy adapt --config /etc/caddy/Caddyfile --adapter caddyfile | node scripts/caddy-export.mjs --input - --dir /srv/example/export
node scripts/caddy-export.mjs --input /srv/example/active.json --dir /srv/example/export
```

- **Aktywna konfiguracja.** Eksporter wykonuje wyłącznie `GET /config/apps/http/servers/` przez lokalny adres zwrotny IPv4 lub IPv6 albo gniazdo Unix. Odrzuca przekierowania. Nie wystawiaj portu administracyjnego do sieci. Gdy Caddy działa w Dockerze, eksporter może współdzielić jego przestrzeń sieciową. Przykład po ustawieniu `CADDY_CONTAINER` i `SPDPAGE_IMAGE` to `docker run --rm --network "container:$CADDY_CONTAINER" --user "$(id -u):$(id -g)" --no-healthcheck --entrypoint node -v /srv/example/export:/export "$SPDPAGE_IMAGE" scripts/caddy-export.mjs --api http://127.0.0.1:2019 --dir /export --watch`. Sam pulpit pozostaw w jego zwykłej sieci.
- **Bez API.** Uruchamiaj wariant plikowy lub potok co minutę z własnego harmonogramu, tylko dla faktycznie używanej konfiguracji. Przy adaptacji zachowaj te same moduły, środowisko i importy Caddy. Po zmianach przez API lub wznowieniu pracy zawartość pliku może odbiegać od aktywnej konfiguracji. Sam odczyt pliku nie potwierdza działania Caddy. Bez wiarygodnych danych o działaniu pozostaw czyszczenie wyłączone. Nadal można podłączyć bezpośrednio zaufany JSON `apps.http.servers` oczyszczony z sekretów. Surowy tekst Caddyfile wymaga adaptacji. Tylko plik z eksportera zawiera dane o świeżości.
- **Dostępność.** Tylko dla zaufanej konfiguracji dodaj `--probe-names`, aby sprawdzić po TCP pojedynczą usługę podaną z nazwy, np. `photos:8080`, z sieci Caddy. Eksport zapisuje powodzenie bez nazwy wewnętrznej i zgadywania IP. Połączenie TCP nie sprawdza treści odpowiedzi aplikacji. Automatyczny komentarz IP, adres widgetu i czyszczenie nadal wymagają jawnego IP. Obsługiwane są dokładne nazwy DNS dla tras głównych HTTP 80 i HTTPS 443. Trasy mieszane lub warunkowe mogą oznaczać niepełny skan i wstrzymać czyszczenie.
- **Przerwy.** Tryb ciągły odświeża dane co minutę. Błąd oznacza eksport jako niedostępny. Po trzech minutach bez odświeżenia pulpit odrzuci plik. Po przerwie czyszczenie wymaga nowych potwierdzeń. Zsynchronizuj zegary maszyn.

### Skanowanie

W Ustawienia → Automatyzacja włącz skanowanie i wybierz grupę domyślną zakładek. Pierwszy skuteczny skan dopasowuje istniejące linki i pozostawia brakujące odpowiadające aplikacje do zatwierdzenia; następne nowe aplikacje mogą trafiać na zakładki automatycznie. Czyszczenie początkowo jest wyłączone i wymaga jednoznacznego IP upstreamu i potwierdzonego działania monitorowanego hosta o tym samym IP. Pusta, niedostępna lub niejednoznaczna konfiguracja nie jest dowodem usunięcia. Istniejące skonfigurowane połączenia Docker i Portainer uzupełniają aplikację z Caddy tylko przy dokładnym dopasowaniu IP i portu; same nie tworzą zakładek. Nie wymagamy dodatkowych etykiet kontenerów ani nowego dostępu do API. Opcjonalny link SPDpage w powiadomieniach jest przekazywany dopiero po wpisaniu go w ustawieniach Automatyzacji. Mechanizm działa zachowawczo; sprawdź właściwy eksport Caddy przed włączeniem czyszczenia. Kopie z hasłem zachowują dane dostępowe z archiwum widgetów; nieszyfrowane nie zawierają zarchiwizowanego YAML.

**Lokalna edycja zakładek.** W dowolnym układzie zakładek odblokuj edycję i włącz suwak. Zielony komunikat pozostaje podczas edycji, czerwony po wyłączeniu znika po pięciu sekundach. Zmieniasz i porządkujesz tylko zakładki, bez edycji całego pulpitu. W Ustawieniach osobna podstrona **Propozycje zakładek i widgetów** pokazuje istniejące trasy Caddy nad propozycjami widgetów, z poziomym separatorem i wspólnym przewijaniem ustawień. Nie tworzy ani nie sugeruje zmian DNS. Wybór motywu strony domownika jest na dole tej strony.

## Nowości 1.0.7 krok po kroku

### Ustawienia i niezależne okna

1. Otwórz **Ustawienia** (koło zębate) na pulpicie. Menu ma cztery grupy: **Wygląd i użytkowanie** (Ustawienia strony, Motyw i tapeta, Układ strony, Język i dostęp, Na telefonie, Strony dla domowników); **Automatyzacja i powiadomienia** (Automatyzacja, Propozycje zakładek i widżetów, Powiadomienia, Ustawienia powiadomień); **Administracja** (Pliki konfiguracji, Kreator i import, Kopia zapasowa, Diagnostyka); **Informacje** (O SPDpage).
2. Otwórz odpowiednią podstronę. Na komputerze przeciągnij nagłówek panelu, aby go odpiąć lub zadokować przy krawędzi. Rozmiar pływającego okna zmienisz, przeciągając boki, dół lub dolne narożniki. Edytor zadokowany z obu stron ma 546 pikseli CSS (o 30% więcej, z uwzględnieniem skali i szerokości ekranu). Nazwa grupy wykorzystuje wolne miejsce, a ołówek, strzałki zmiany kolejności, separator, licznik obiektów i znacznik rozwijania mają stałe pozycje po prawej, również w oknie i na telefonie. Edytuj i Ustawienia niezależnie zapamiętują rozmiar i pozycję w tej przeglądarce; widok telefonu pozostaje niezależny. W obu edytorach nazwy grup i elementów mają kompaktową czcionkę 14 px, zachowując zawijanie tekstu oraz pierwotne obszary dotykowe.
3. W czystej instalacji odblokuj edycję za pomocą kodu startowego z serwera i ustaw hasło edycji. Nie resetuj istniejącego konta w celu testu; dotychczasowe dane uwierzytelniania zostają zachowane. Zobacz [Pierwsze uruchomienie i import](#pierwsze-uruchomienie-i-import).

### Ukrywanie i przywracanie sekcji pulpitu

1. Odblokuj edycję, otwórz **Edytuj** i wybierz sekcję usług, której widoczność chcesz zmienić.
2. Włącz **Ukryj na stronie głównej** i zapisz. Sekcja przestaje zajmować miejsce na głównym pulpicie, jednak jej usługi, konfiguracja widgetów i kolejność pozostają zachowane.
3. Wróć do tego samego edytora sekcji i wyłącz suwak, aby ją przywrócić. Ukrywanie działa niezależnie od zwijania. Nie ukrywa sekcji na stronie domowników.

### Wykrywanie aplikacji i przegląd propozycji

1. Podłącz źródło JSON Caddy tylko do odczytu zgodnie z [Wykrywaniem z Caddy](#wykrywanie-z-caddy). Sprawdź uprawnienia jako rzeczywisty użytkownik kontenera. Nie udostępniaj SPDpage prawa zapisu konfiguracji Caddy ani otwartego portu administracyjnego. Jeżeli pełna konfiguracja zawiera sekrety, wybierz przefiltrowany eksport.
2. W **Ustawienia → Automatyzacja** włącz skanowanie, określ interwał, domyślną grupę zakładek i sposób obsługi widgetów. Zapisz ustawienia i wybierz **Skanuj teraz**. Pierwszy skuteczny skan pozostawia propozycje do przeglądu; kolejne nowo wykryte istniejące trasy mogą dodawać zakładki automatycznie zgodnie z ustawieniami. Czyszczenie jest domyślnie wyłączone: włącz je dopiero po potwierdzeniu wiarygodności źródła i stanu hostów.
3. Otwórz **Ustawienia → Propozycje zakładek i widżetów**. Zakładki są u góry, widgety niżej, z jednym przewijaniem i pomarańczowym wyróżnieniem. Zaakceptuj albo odrzuć propozycję; dla widgetu wybierz grupę i wprowadź wymagane dane dostępowe. SPDpage wykrywa istniejące trasy DNS, nie tworzy wpisów DNS i nie zmienia konfiguracji Caddy. Historię skanów i archiwum odzyskiwania sprawdzisz w Automatyzacji.
4. Aby zmienić jedynie zakładki, odblokuj edycję i włącz lokalny suwak w strefie zakładek. Zielony status pozostaje podczas edycji. Użyj ołówka oraz akcji porządkowania, aby zmienić skrót, jego grupę lub kolejność. Wyłącz suwak: czerwony komunikat po około pięciu sekundach znika. Nie włącza to edycji całego pulpitu. Na telefonie przytrzymaj zakładkę, aby otworzyć jej edytor. Ctrl + lewy przycisk myszy pokazuje prywatny komentarz IP:port z kopiowaniem; Ctrl + prawy przycisk kopiuje adres bezpośrednio. Separatory grup pozostają wyrównane także przy zawijanych nazwach.

### Powiadomienia i osobna konfiguracja

1. Otwórz **Ustawienia → Powiadomienia**. To widok informacyjny: najpierw bieżące problemy hostów i dysków, następnie zdarzenia automatyzacji. Nie ma w nim akcji edycji, zmiany grupy ani zapisu.
2. Otwórz **Ustawienia → Ustawienia powiadomień**, aby ustawić obsługiwane kanały (ntfy, Discord, Telegram), wybór zdarzeń hostów i automatyzacji oraz progi. Alerty CPU i RAM wymagają włączenia, początkowy próg to 90%. Zapisz zmiany. Dotychczasowe ustawienia kanałów pozostają zachowane; ponowienia dotyczą tylko kanałów, do których wysyłka się nie udała.
3. W **Ustawienia → Diagnostyka**, po odblokowaniu edycji, skontroluj integracje. Chroniony widok obejmuje kontrolki PSN, Portainera, Sonarr, Radarr, Lidarr i Seerr oraz wiek ostatniego poprawnego odczytu. Raport nie zawiera prywatnej konfiguracji. Źródła monitoringu ustawiaj w edycji hostów i dysków; pulpit nie restartuje kontenerów.

### Strony domowników, widgety i wygląd

- **Ustawienia → Strony dla domowników**: wybierz usługi na danej stronie. Każda strona może mieć własną kolejność oraz nadpisania nazw, ikon, opisów i szczegółów widgetów. Jej przełącznik motywu znajduje się w jej stopce. W razie potrzeby pobierz skrót na pulpit Windows.
- Automatyczna korekta kontrastu własnych ikon i obrazów dotyczy tylko wyświetlania. Nie zmienia źródłowych obrazów ani adresów. Podpisy widgetów korzystają z wybranego języka tam, gdzie są przetłumaczone; ręcznie nadane nazwy pozostają bez zmian. Przy bazowym adresie widgetu zwróć uwagę na przetłumaczoną podpowiedź dotyczącą końcowego ukośnika, jeśli jest widoczna.
- Zobacz [zrzuty nowych funkcji](https://github.com/spdpcbuild-dev/spdpage/blob/latest/docs/screenshots.md#new-in-spdpage-107--nowości-w-spdpage-107) oraz wcześniejsze rozdziały o kopiach zapasowych, motywach, monitorowaniu hostów i instalacji na telefonie.
