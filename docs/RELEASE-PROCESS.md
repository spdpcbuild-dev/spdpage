# SPDpage • wydania i weryfikacja

26 grudnia 2026 · [Przekazanie prac](HANDOVER.md) · [Dowody z CI](AUDIT-1.0.6.md)

## Autorstwo commitów we wszystkich gałęziach

Obowiązują [ogólne wymagania pipeline dla konta spdpcbuild-dev](https://github.com/spdpcbuild-dev/spdpcbuild-dev/blob/dev/PIPELINE.md). Każdy nowy commit wykonany w imieniu właściciela, także przez Claude’a, ChatGPT lub automatyzację, musi mieć autora i zatwierdzającego powiązanych z kontem `spdpcbuild-dev` (ID `334140785`). Przed zapisem sprawdzić tożsamość Git i konto połączenia, a po zapisie oba powiązania w GitHub API. Zachować autorstwo importowanych commitów Homepage.

## Wymagania 1.0.7 • obowiązują od 26 grudnia 2026

[Harmonogram i podział prac z Claude’em](PLAN-1.0.7.md) · [Zadania](TASKS.md)

Każdy kanał publikuje swój obraz w GitHub Container Registry. Niezależnie od publikacji w GHCR właściciel buduje obraz na lokalnym serwerze testowym ze źródeł GitHub. Dev, beta i rc mają identyczną procedurę. Pobranie gotowego obrazu z rejestru nie zastępuje testu lokalnego buildu.

| Gałąź źródłowa GitHub | Lokalny checkout | Lokalny obraz | Tag kanału w ghcr.io/spdpcbuild-dev/spdpage | Przykład wersji obrazu |
|---|---|---|---|---|
| dev | dev | spdpage:dev | :dev | :1.0.7-dev |
| beta | beta | spdpage:beta | :beta | :1.0.7-beta.1 |
| rc | rc | spdpage:rc | :rc | :1.0.7-rc.1 |
| latest | latest | spdpage:latest | :latest | :1.0.7 |

Na starcie prac udostępniamy wyłącznie wersję rozwojową. Tworzenie gałęzi beta i rc oraz publikacja kolejnych kanałów dopiero po decyzji o awansie. Wersja stabilna pozostaje 1.0.6. Obowiązują ruchome terminy z [planu](PLAN-1.0.7.md). Awans na latest wymaga akceptacji właściciela.

### Jeden blok wdrożenia dla wersji

- Proste zmiany i poprawki łączymy na GitHubie w jednym zestawie do testów. Podział na zadania, commity i PR służy pracy zespołu. Jeden uzgodniony stan dev, jeden blok poleceń dla właściciela i jedna wspólna lista kontrolna. Wyjątkiem mogą być bardzo duże zmiany, z uzasadnieniem przed podziałem.
- Po zakończeniu CI podać SHA i wersję. Blok ma sprawdzić zgodność pobranej rewizji z zatwierdzonym SHA. Po lokalnym uruchomieniu kontenera zapisać czas rozpoczęcia testów. Sama publikacja w GHCR ani zbudowanie obrazu nie uruchamiają tego okresu.
- Po 4–5 dniach lokalnych testów dev właściciel podejmuje decyzję o becie. Beta trwa dłużej, jednocześnie lokalnie i publicznie. Proponujemy 14 dni, z możliwością wydłużenia. RC trwa maksymalnie 5 dni. Jeśli brakuje potwierdzenia lub jest usterka blokująca, wstrzymać awans. Czas nie zastępuje zgody właściciela.

### Lokalny build z gałęzi • procedura dla dev, beta i rc

Uruchomić w dedykowanym klonie źródeł bez własnych zmian i lokalnych commitów do zachowania. Wartość CHANNEL wybiera równocześnie zdalną gałąź, lokalną gałąź i tag obrazu. Nie pobierać latest do dev. W publicznej dokumentacji pomijamy prywatną ścieżkę hosta.

```bash
(
  set -eu
  CHANNEL=dev
  EXPECTED_SHA='WPISZ_PELNE_SHA_ZATWIERDZONEGO_ZESTAWU'
  case "$CHANNEL" in dev|beta|rc) ;; *) exit 2 ;; esac
  test -z "$(sudo git status --porcelain)" || { echo "Zachowaj lokalne zmiany przed budowaniem"; exit 1; }
  sudo git fetch https://github.com/spdpcbuild-dev/spdpage.git "refs/heads/$CHANNEL"
  SHA=$(sudo git rev-parse FETCH_HEAD)
  test -n "${EXPECTED_SHA:-}" && test "$SHA" = "$EXPECTED_SHA" || { echo "Sprawdź SHA zatwierdzonego zestawu"; exit 1; }
  if sudo git show-ref --verify --quiet "refs/heads/$CHANNEL"; then
    sudo git merge-base --is-ancestor "refs/heads/$CHANNEL" "$SHA" || { echo "Rozbieżna historia lokalnej gałęzi"; exit 1; }
  fi
  sudo git checkout -B "$CHANNEL" "$SHA"
  test "$(sudo git rev-parse HEAD)" = "$SHA"
  VERSION=$(sed -n 's/^  "version": "\([^"]*\)",.*/\1/p' package.json)
  test -n "$VERSION"
  sudo docker build --build-arg VERSION="$VERSION" --build-arg REVISION="$SHA" \
    --label "org.opencontainers.image.revision=$SHA" --label "org.opencontainers.image.version=$VERSION" \
    -t "spdpage:$CHANNEL" .
  sudo git log -1 --oneline
  echo "GOTOWE $VERSION • spdpage:$CHANNEL"
)
```

W przekazywanym bloku uzupełnić CHANNEL i EXPECTED_SHA dla danego kanału. Ten blok buduje obraz i pozostawia działający kontener bez zmian. Lokalny build sprawdza kod z wybranej rewizji. Nie zastępuje sprawdzenia digestu oficjalnego obrazu w GHCR. Wersja bazowa zamrożonego kandydata pozostaje stała od beta do latest, numer iteracji jest w tagu rejestru.

## Stan przed etapem 1

W chwili audytu istnieją dev i latest. [Docker image](../.github/workflows/docker-image.yml) ma wyzwalacze ręczne, push na latest i tagi wersji stabilnej lub z końcówką -dev. Nowy numer na latest wymaga pasujących notatek docs/releases i braku istniejącego tagu. Sam zielony wynik workflow może oznaczać tylko sprawdzenie numeru. Obecna kolejność obejmuje lint, testy, build, push obrazu, próby uruchomienia po digest na obu architekturach i zależne od wyniku utworzenie wydania. [Project page](../.github/workflows/website.yml) publikuje stronę ręcznie lub po zmianach wskazanych ścieżek na latest. Zapis dokumentacji na dev nie publikuje wydania.

## Uzgodniony model docelowy • jeszcze niewdrożony

| Gałąź | Tag obrazu | Zastosowanie |
|---|---|---|
| dev | `:dev` | Rozwój, przegląd zmian i testy automatyczne |
| beta | `:beta` | Testy lokalne i publiczne, roboczo 14 dni |
| rc | `:rc` | Kandydat do wydania przez maksymalnie 5 dni |
| latest | `:latest` | Stabilny obraz po przejściu obu etapów |
| Tag Git wydania | `:<wersja>` | Niezmienny punkt powrotu |

Okno bety liczymy od jej rzeczywistej publikacji. Prace na dev mogą trwać dalej. Zamrozić zestaw funkcji kandydata. Upływ czasu bez przeprowadzenia testu nie stanowi dowodu jakości.

## Docelowa procedura techniczna

1. Oddzielić CI dla dev i PR od zadań publikujących. Testy zmian bez dostępu do publikacji. Kontrolować też build strony i przykłady dokumentacji, jeśli dotyczą zmiany.
2. Przypiąć SHA, wersję docelową i zależności. Zbudować raz wieloarchitekturowy obraz pod tymczasowym identyfikatorem. Zapisać digest manifestu i identyfikatory architektur. Sprawdzić start, stronę, API, ikony, hosty i trwałość konfiguracji na amd64 i arm64.
3. Po sukcesie oznaczyć ten sam digest jako beta. W metadanych wydania zapisać źródłowy commit, digest, dokładny czas rozpoczęcia etapu, wyniki CI i uwagi testerów. Nie wpisywać nazwy kanału na stałe do binariów, jeżeli zmuszałoby to do przebudowy.
4. Po zakończeniu okna testów beta i zamknięciu blokujących usterek promować sprawdzony commit i digest do rc. Po zakończeniu okna RC porównać digest, zebrać wyniki i uzyskać decyzję właściciela. Nie pobierać w tym celu bieżącego czubka dev.
5. Przy błędzie zatrzymać promocję, naprawić na dev, dodać test regresji. Proponowana reguła dla zmiany obrazu to nowy digest i ponowny cykl od bety. Zmiana samej dokumentacji wymaga potwierdzenia, że artefakt się nie zmienił.
6. Przyjąć tag wersji oraz latest dopiero po weryfikacji. Zastąpić dzisiejsze automatyczne przebudowanie na latest mechanizmem promocji, wykluczyć drugą publikację z tagu lub ręcznego uruchomienia. Sprawdzić, że wersja archiwalna nie została nadpisana. Opublikować dwujęzyczne notatki, GitHub Release, stronę i w przyszłości demo.
7. Zweryfikować odczyt tagów z rejestru i dostępność strony. Zachować poprzedni digest. W razie problemu wstrzymać promocje, sprawdzić zgodność konfiguracji, wskazać poprzedni działający obraz i odnotować wycofanie. Ścieżka pilnych poprawek wymaga osobnego uzgodnienia. Nie zakładać samoczynnego skrócenia testów.

## Kryteria próby przed wdrożeniem

Przećwiczyć na izolowanym przykładzie sukces, nieudany start na jednej architekturze, zmianę dev podczas bety, błąd w rc, równoległy przebieg i powtórzenie istniejącego wydania. W każdym negatywnym scenariuszu dotychczasowe latest ma pozostać bez zmian. Potwierdzić zgodność digestów beta, rc i wydania. Dopiero po akceptacji zmieniać workflow i tworzyć gałęzie.
