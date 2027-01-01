[English](metric-history.md) | **Polski**

# Historia obserwowanych parametrów

Kompaktowe widgety SPDpage już odczytują wartości liczbowe ze skonfigurowanych usług. W wymienionych poniżej, sprawdzonych widgetach opcjonalny widok rozszerzony może rysować wykres zmian obserwowanych przez otwarty pulpit (lub osobne okno szczegółów).

## Konfiguracja

1. Edytuj skrót i jego widget za pomocą ołówka.
2. W Ustawieniach dodatkowych wybierz wykresy: widok standardowy otwiera wybrane dane w podglądzie, a rozszerzony pokazuje je na stałe bez podglądu. Domyślnie zaznaczone są pierwsze dwie dostępne opcje wykresów.
3. Zapisz. Wartości kompaktowego kafla i ich przełączniki pozostają bez zmian. Wykres może korzystać z wartości ukrytej na kompaktowym kaflu, o ile istniejące dane widgetu ją zawierają.

Przykład w `services.yaml`:

```yaml
- Monitoring:
    - Router:
        widget:
          type: fritzbox
          url: http://fritz.box
          fields: [connectionStatus, uptime, received]
          extended: true
          metricHistory: fritzbox.down,fritzbox.up
```

Ustaw `metricHistory: none`, aby wyłączyć wszystkie wykresy i zachować widok rozszerzony. Opcja zawiera stałe identyfikatory pól, a nie tłumaczone nazwy.

## Dostępne wykresy

| Widget | Sprawdzone pola wykresów |
| --- | --- |
| Arcane | działające, zatrzymane i wszystkie kontenery; obrazy, używane i nieużywane obrazy, aktualizacje obrazów |
| File Browser | wolne, zajęte i całkowite miejsce |
| Omada | podłączone AP, aktywni użytkownicy, alerty, bramy i przełączniki |
| evcc | raportowana moc PV, sieci, domu i ładowarek (W) |
| Gatus | zbiorcza dostępność, cele działające i niedostępne |
| Healthchecks | liczba działających i niedostępnych kontroli w trybie zbiorczym (nie pojedynczego UUID) |
| Prometheus | działające, niedostępne i wszystkie cele |
| Docker | CPU, pamięć, bajty odebrane i wysłane (istniejąca konfiguracja widgetu Docker) |
| Proxmox | CPU i pamięć klastra lub węzła |
| pfSense | obciążenie, pamięć, temperatura i dysk (gdy dostępny) |
| OPNsense | CPU, bajty wysłane i odebrane przez WAN |
| Unraid | CPU, wolna/zajęta pamięć, wykorzystanie pamięci, zajęte/wolne miejsce i wykorzystanie macierzy, nieprzeczytane powiadomienia |
| FRITZ!Box | rzeczywista i maksymalna prędkość pobierania/wysyłania, całkowita liczba bajtów odebranych/wysłanych, czas działania |
| Przekaźnik Syncthing (`strelaysrv`) | przekazane dane, aktywne sesje, połączenia |
| MySpeed | pobieranie, wysyłanie i ping z ostatniego testu |
| NZBGet | prędkość transferu, pozostałe i pobrane bajty |
| pyLoad | prędkość transferu, aktywne, oczekujące i wszystkie pobrania |
| Transmission, Deluge, Flood | prędkość pobierania i wysyłania, liczba nieukończonych i ukończonych torrentów |
| qui | prędkość pobierania i wysyłania, wszystkie torrenty i torrenty z błędem, wolne miejsce |
| Tdarr | zaoszczędzone miejsce |
| JDownloader | całkowity i pozostały rozmiar pobierania, prędkość pobierania, liczba pobrań |
| ruTorrent | aktywne torrenty, prędkość pobierania i wysyłania |
| Syncthing | synchronizacja, połączeni partnerzy, błędy i miejsce |
| Argo CD | aplikacje; zsynchronizowane, niezsynchronizowane i liczby stanów zdrowia |
| Watchtower | liczba przeskanowanych, zaktualizowanych i błędnych kontenerów |
| Zabbix | liczby wyzwalaczy według poziomu ważności |
| Autobrr | zaakceptowane i odrzucone wysłania, liczby filtrów i indeksatorów |
| DevelancacheUI | bajty trafień i chybień pamięci podręcznej |
| Download Station | prędkości pobierania/wysyłania oraz liczby nieukończonych/ukończonych zadań |
| FileFlows | pliki w kolejce, przetwarzane i przetworzone; liczba błędnych wyłącznie w API v2 |
| Medusa | liczba przyszłych odcinków, odcinków w kolejce i aktywnych seriali |
| Mylar | serie, wszystkie zeszyty i poszukiwane zeszyty |
| Readarr | książki poszukiwane, w kolejce i dostępne |
| slskd | liczby wpisów pobierania/wysyłania z API, udostępnione pliki |
| Sportarr | liczby poszukiwanych, oczekujących i lig |
| Unmanic | aktywni/wszyscy pracownicy i oczekujące rekordy z istniejącego zapytania |
| ESPHome | urządzenia online, offline, poza online, nieznane i wszystkie |
| OctoPrint | rzeczywiste temperatury narzędzia i stołu (°C), ukończenie wydruku (%) |
| DiskStation | wolne miejsce, CPU, pamięć i czas działania |
| QNAP | CPU, pamięć, temperatura i wykorzystanie puli/wolumenu |
| OpenMediaVault | liczniki usług, SMART lub pobierania zależnie od wybranej metody RPC |
| TrueNAS | odczyt obciążenia, liczby alertów i czasu działania; dane dysków w osobnym odczytowym widoku v2 |
| UniFi Drive | całkowite, zajęte i wolne miejsce |
| SABnzbd | raportowana prędkość transferu (B/s), liczba pozycji kolejki |
| Atsumeru | serie, archiwa, rozdziały i kategorie |
| Booklore | liczby bibliotek i książek; bez osobistego stanu czytania |
| BookOrbit | książki, autorzy, serie i miejsce; bez osobistego stanu czytania |
| Calibre-Web | liczby książek, autorów, kategorii i serii |
| Channels DVR | programy, nagrania, zaplanowane nagrania i reguły nagrywania |
| Ombi | liczby oczekujących, zatwierdzonych i dostępnych żądań |
| Suwayomi | liczby pobranych i niepobranych rozdziałów; obowiązują pola wybrane dla kompaktowego API |
| TubeArchivist | oczekujące pobrania, liczby filmów, kanałów i list odtwarzania |
| Karakeep | jedynie liczby zakładek, ulubionych, archiwalnych, zaznaczeń, list i tagów |
| Linkwarden | liczby odnośników, kolekcji i tagów |
| Mailcow | zbiorcze liczby domen, skrzynek, wiadomości i miejsca (bez adresów ani nazw domen) |
| Trilium | liczba aktywnych notatek i rozmiar bazy (nie wersja) |
| Vikunja | liczba projektów i bieżące zbiorcze liczniki zadań, bez tytułów zadań |
| HDHomeRun | liczby kanałów i kanałów HD, siła i jakość sygnału oraz jakość symboli wybranego tunera (%) |
| Homebox | liczby przedmiotów, gwarancji, lokalizacji, etykiet i użytkowników |
| Mealie | liczby przepisów, kategorii, tagów i użytkowników |
| Paperless-ngx | liczby dokumentów w skrzynce i wszystkich dokumentów |
| Plant-it | liczby roślin, zdarzeń, zdjęć i gatunków |
| ChangeDetection.io | liczby obserwowanych i zmienionych pozycji |
| FreshRSS | liczby nieprzeczytanych wpisów i subskrypcji |
| Miniflux | liczby nieprzeczytanych i przeczytanych wpisów |
| GameDig | gracze, opóźnienie, maksymalna liczba graczy i boty |
| Minecraft | gracze i opóźnienie |
| Mastodon | liczby użytkowników, wpisów i domen instancji |
| Azure DevOps | liczby wszystkich, własnych i zaakceptowanych pull requestów |
| GitLab | projekty, scalenia, zgłoszenia i grupy |
| HBM | siedem ograniczonych zbiorczych liczników homepage: udane, ostrzeżenia, nieudane, alarmy, hosty, kolejka, harmonogramy |

| LubeLogger | liczniki pojazdów, rejestrów i przypomnień (opt-in) |
| Tandoor | przepisy, słowa kluczowe i użytkownicy |
| Wallos | licznik aktywnych subskrypcji (opt-in) |
| Ghostfolio | wyłącznie istniejące procentowe wyniki okresów (opt-in) |
| SparkyFitness | wyłącznie istniejące kalorie i kroki (opt-in) |
| Dispatcharr | agregaty transmisji, kanałów, klientów i bitrate |
| Tracearr | agregaty transmisji, transkodowania, odtworzeń i bitrate |
| xTeVe | istniejące liczniki transmisji |
| YourSpotify | istniejące agregaty utworów, czasu i artystów (opt-in) |

## Zakres i ograniczenia

- Są to 300 pól wykresów dla 82 typów runtime, bez zmian zapytań do usług i układu kompaktowego. OctoPrint zachowuje teraz prawidłowy odczyt 0°C lub 0% zamiast traktować go jako brak danych. Istniejące dedykowane widoki rozszerzone (np. Netdata, PeaNUT i Uptime Kuma) działają niezależnie.
- Wykresy pokazują wyłącznie skończone, jawnie liczbowe odczyty już dostarczone do widgetu. Sformatowane ciągi znaków, wartości logiczne, nieobsługiwane pola, identyfikatory kont i dane dostępowe nie są przekształcane w dane wykresu. Brak odczytu nie jest zastępowany zerem.
- Tylko zaznaczony wykres zapisuje obserwowane zmiany wartości, z ograniczeniem liczby zmian lub znaczników niedostępności według globalnego trybu wykresów. Powtórzenie identycznej wartości nie jest nową obserwacją. Czas oznacza moment obserwacji w przeglądarce, **nie** historyczny znacznik czasu z API. Wykres może rozpocząć się od jednego rzeczywistego punktu i ma przerwy w okresach niedostępności odczytów. Nie zastępuje bazy monitoringu z próbkowaniem czasu.
- Historia pozostaje lokalna dla otwartego widoku rozszerzonego. Zamknięcie widoku, odświeżenie strony lub wyłączenie wykresu usuwa jego obserwacje. Pulpit i okno szczegółów są niezależne. Zmiana połączenia lub konta widgetu automatycznie rozpoczyna nową historię po zapisaniu. Nieprzezroczyste identyfikatory rewizji konfiguracji wydawane przez serwer izolują pamięć odczytów i odrzucają nieaktualne żądania; nie zawierają czytelnych adresów ani danych dostępowych. Zmiana wyboru wykresów nie usuwa historii pozostałych wykresów.
- Bez dodatkowego odpytywania, ciasteczek, pamięci lokalnej, zapisu na serwerze i rejestrowania przy zamkniętej stronie. Częstotliwość odświeżania pozostaje taka jak w kompaktowym widgecie. Jeśli opcja widgetu całkowicie pomija pole (np. opcjonalny odczyt dysku pfSense), włącz odpowiednie pole, aby otrzymać pomiary. FRITZ!Box wymaga włączonego przynajmniej jednego pola z danej grupy SOAP (np. odebrane bajty aktywują grupę transferu). Ścisłe, nieujemne liczby całkowite z protokołu SOAP są typowane przez istniejący proxy FRITZ!Box; niejednoznaczne, lokalizowane ciągi znaków z liczbami celowo pozostają niedostępne.
- Funkcja historii obserwowanych parametrów jest częścią SPDpage, a nie samodzielnego dodatku do Homepage.

Dane z kolejki Unmanic mogą pojawić się jako pojedynczy punkt, ponieważ istniejący widget odczytuje tę kolejkę przy otwarciu widoku. W Download Station brak któregokolwiek składowego odczytu transferu lub rozmiaru nie jest zastępowany zerem. FileFlows v1 nie zgłasza liczby błędów; pole błędów pozostaje niedostępne.

SABnzbd dopuszcza do wykresu wyłącznie ścisły zapis protokołu prędkości (nieujemne liczby dziesiętne oraz jednostki B/K/M/G/T/P); obliczenie B/s odpowiada istniejącemu widgetowi. Mailcow wymaga dokładnych nieujemnych liczb całkowitych z API, nie częściowo rozpoznanych ciągów znaków. W Suwayomi pola ustawione w kompaktowej konfiguracji decydują o istniejącym zapytaniu GraphQL; wybrany wykres nie rozszerza zapytania. W HDHomeRun nie są zapisywane adres klienta, nazwy ani numery kanału.

**PrometheusMetric:** pozostaje przy standardowym widoku skonfigurowanych ręcznie zapytań PromQL. Pierwszy wynik wektora może zmieniać tożsamość w kolejnych odczytach, skala i jednostka są definiowane przez użytkownika, a etykiety serii mogą zawierać prywatne metadane. Automatyczny wykres z takich arbitralnych zapytań mógłby łączyć różne serie lub sugerować nieprawidłowe jednostki. Wiarygodna przyszła funkcja wymagałaby jawnego wyboru pojedynczej, stabilnej serii lub skalaru i jednostki bez poszerzania zapytań. Nie dodano zapytań ani wykresów.

Globalne ustawienia wykresów dotyczą także wybranych obserwacji. Zwykłe zapytania widgetu stosują zapisany interwał, wyłącznie w otwartym widoku; bez osobnego kolektora i fikcyjnych próbek. Tryb 24 h ogranicza się do danych z sesji; na żywo do 60 zmian, tryb dzienny do 1440 rzeczywistych obserwacji.
