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

Na starcie prac udostępniamy wyłącznie wersję rozwojową. Gałęzie beta i rc powstają przy pierwszym awansie. Wersja stabilna pozostaje 1.0.6. Obowiązują ruchome terminy z [planu](PLAN-1.0.7.md). Awans na latest wymaga akceptacji właściciela.

### Droga wersji: dev, beta, RC, latest

Decyzja właściciela z 26 grudnia 2026. Zastępuje wcześniejsze okna 4–5 dni dev, 14 dni beta i do 5 dni RC.

| Etap | Ile trwa | Kto testuje | Co kończy etap |
|---|---|---|---|
| dev | minimum 10 dni od uruchomienia pełnej wersji u właściciela | właściciel | brak uwag albo wdrożone poprawki |
| beta | 5 dni od publikacji | właściciel i chętni, publicznie | upływ 5 dni, awans na RC jest automatyczny |
| RC | minimum 10 dni od publikacji | wszyscy, publicznie, z prośbą o opinie | zgoda właściciela |
| latest | do następnej wersji | wszyscy | |

Od uruchomienia pełnej wersji na dev do latest mija więc co najmniej 25 dni. Kolejne wydania stabilne dzieli od 30 do 60 dni, według [cyklu życia wersji](PLAN-1.0.7.md#cykl-życia-wersji).

- **Dev.** 10 dni liczymy od chwili, gdy cały uzgodniony zakres działa na serwerze właściciela, a nie od pierwszego commitu ani publikacji obrazu. Usterki poprawiamy w tym czasie. Wdrożenie poprawki nie zaczyna liczenia od nowa: po 10 dniach i poprawkach wersja przechodzi do bety.
- **Beta.** Publiczna od pierwszego dnia, ale bez głośnego ogłaszania. Po 5 dniach wersja sama dostaje status Release Candidate. Awans zatrzymuje tylko znana usterka blokująca, czyli taka, która psuje stronę, konfigurację lub bezpieczeństwo.
- **Release Candidate.** Publiczny obraz, wydanie na GitHubie oznaczone jako „Pre-release” oraz informacja na stronie projektu i w README z prośbą o testy i uwagi. Do RC trafiają tylko poprawki błędów.
- **Latest.** Najwcześniej po 10 dniach RC i zawsze po zgodzie właściciela. Upływ czasu sam nie wydaje wersji stabilnej.

Propozycja do potwierdzenia przez właściciela: poprawka zmieniająca obraz w trakcie RC daje kolejny numer (rc.2) i liczy 10 dni od nowa, bo testowany jest już inny obraz. Poprawka samej dokumentacji niczego nie przesuwa.

#### Tekst ogłoszenia Release Candidate

Do wydania na GitHubie, README i strony projektu. Podmienić numer i datę, usunąć po wydaniu wersji stabilnej.

> **SPDpage 1.0.7 Release Candidate jest gotowy do testów.** To wersja, która ma zostać następnym stabilnym wydaniem, najwcześniej DD.MM.RRRR. Jeśli możesz, uruchom ją obok swojej obecnej i daj znać, co działa, a co nie: przyda się każda uwaga, także ta najmniejsza. Przed próbą zrób kopię w Ustawienia > Kopia zapasowa. Obraz: `ghcr.io/spdpcbuild-dev/spdpage:rc`. Uwagi: [zgłoszenia na GitHubie](https://github.com/spdpcbuild-dev/spdpage/issues). Stabilna wersja to nadal `latest`.

> **SPDpage 1.0.7 Release Candidate is ready for testing.** It is meant to become the next stable release, on YYYY-MM-DD at the earliest. If you can, run it beside your present one and tell us what works and what does not: every remark helps, even the smallest. Make a backup first in Settings > Backup. Image: `ghcr.io/spdpcbuild-dev/spdpage:rc`. Remarks: [issues on GitHub](https://github.com/spdpcbuild-dev/spdpage/issues). The stable version is still `latest`.

#### Czego jeszcze brakuje w automatyzacji

Stan na 26 grudnia 2026. Zadanie A14 w [rejestrze](TASKS.md).

- Gałęzie beta i rc jeszcze nie istnieją. Workflow obrazu jest na nie przygotowany.
- Awans z bety na RC wymaga dziś ręcznego uruchomienia workflow z numerem i digestem. Potrzebne jest zadanie, które po 5 dniach zrobi to samo.
- Wydanie na GitHubie powstaje dziś tylko dla latest. Potrzebne jest „Pre-release” dla RC.
- Strona projektu powstaje z latest, więc informacja o RC musi trafić na nią bez publikowania kodu RC jako stabilnego.

### Jeden blok wdrożenia dla wersji

- Proste zmiany i poprawki łączymy na GitHubie w jednym zestawie do testów. Podział na zadania, commity i PR służy pracy zespołu. Jeden uzgodniony stan dev, jeden blok poleceń dla właściciela i jedna wspólna lista kontrolna. Wyjątkiem mogą być bardzo duże zmiany, z uzasadnieniem przed podziałem.
- Po zakończeniu CI podać SHA i wersję. Blok ma sprawdzić zgodność pobranej rewizji z zatwierdzonym SHA. Po lokalnym uruchomieniu kontenera zapisać czas rozpoczęcia testów. Sama publikacja w GHCR ani zbudowanie obrazu nie uruchamiają tego okresu.
- Po co najmniej 10 dniach testów dev wersja przechodzi do bety na 5 dni, potem automatycznie do RC na co najmniej 10 dni. Szczegóły w [drodze wersji](#droga-wersji-dev-beta-rc-latest). Usterka blokująca wstrzymuje awans, a latest wymaga zgody właściciela.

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
| beta | `:beta` | Testy lokalne i publiczne, 5 dni |
| rc | `:rc` | Publiczny kandydat do wydania, minimum 10 dni |
| latest | `:latest` | Stabilny obraz po przejściu obu etapów |
| Tag Git wydania | `:<wersja>` | Niezmienny punkt powrotu |

Okno bety liczymy od jej rzeczywistej publikacji. Prace na dev mogą trwać dalej. Zamrozić zestaw funkcji kandydata. Upływ czasu bez przeprowadzenia testu nie stanowi dowodu jakości.

## Docelowa procedura techniczna

1. Oddzielić CI dla dev i PR od zadań publikujących. Testy zmian bez dostępu do publikacji. Kontrolować też build strony i przykłady dokumentacji, jeśli dotyczą zmiany.
2. Przypiąć SHA, wersję docelową i zależności. Zbudować raz wieloarchitekturowy obraz pod tymczasowym identyfikatorem. Zapisać digest manifestu i identyfikatory architektur. Sprawdzić start, stronę, API, ikony, hosty i trwałość konfiguracji na amd64 i arm64.
3. Po sukcesie oznaczyć ten sam digest jako beta. W metadanych wydania zapisać źródłowy commit, digest, dokładny czas rozpoczęcia etapu, wyniki CI i uwagi testerów. Nie wpisywać nazwy kanału na stałe do binariów, jeżeli zmuszałoby to do przebudowy.
4. Po 5 dniach bety bez blokujących usterek automatycznie promować sprawdzony commit i digest do rc. Po co najmniej 10 dniach RC porównać digest, zebrać wyniki i uzyskać decyzję właściciela. Nie pobierać w tym celu bieżącego czubka dev.
5. Przy błędzie blokującym zatrzymać promocję, naprawić na dev i dodać test regresji. Zmieniony obraz dostaje nowy digest i kolejny numer w swoim kanale. Zmiana samej dokumentacji wymaga potwierdzenia, że artefakt się nie zmienił.
6. Przyjąć tag wersji oraz latest dopiero po weryfikacji. Zastąpić dzisiejsze automatyczne przebudowanie na latest mechanizmem promocji, wykluczyć drugą publikację z tagu lub ręcznego uruchomienia. Sprawdzić, że wersja archiwalna nie została nadpisana. Opublikować dwujęzyczne notatki, GitHub Release, stronę i w przyszłości demo.
7. Zweryfikować odczyt tagów z rejestru i dostępność strony. Zachować poprzedni digest. W razie problemu wstrzymać promocje, sprawdzić zgodność konfiguracji, wskazać poprzedni działający obraz i odnotować wycofanie. Ścieżka pilnych poprawek wymaga osobnego uzgodnienia. Nie zakładać samoczynnego skrócenia testów.

## Kryteria próby przed wdrożeniem

Przećwiczyć na izolowanym przykładzie sukces, nieudany start na jednej architekturze, zmianę dev podczas bety, błąd w rc, równoległy przebieg i powtórzenie istniejącego wydania. W każdym negatywnym scenariuszu dotychczasowe latest ma pozostać bez zmian. Potwierdzić zgodność digestów beta, rc i wydania. Dopiero po akceptacji zmieniać workflow i tworzyć gałęzie.
