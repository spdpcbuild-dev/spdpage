# SPDpage • wydania i weryfikacja

26 grudnia 2026 · [Przekazanie prac](HANDOVER.md) · [Dowody z CI](AUDIT-1.0.6.md)

## Autorstwo commitów we wszystkich gałęziach

Obowiązują [ogólne wymagania pipeline dla konta spdpcbuild-dev](https://github.com/spdpcbuild-dev/spdpcbuild-dev/blob/dev/PIPELINE.md). Każdy nowy commit wykonany w imieniu właściciela, także przez Claude’a, ChatGPT lub automatyzację, musi mieć autora i zatwierdzającego powiązanych z kontem `spdpcbuild-dev` (ID `334140785`). Przed zapisem sprawdzić tożsamość Git i konto połączenia, a po zapisie oba powiązania w GitHub API. Zachować autorstwo importowanych commitów Homepage.

## Obecnie

W chwili audytu istnieją dev i latest. [Docker image](../.github/workflows/docker-image.yml) ma wyzwalacze ręczne, push na latest i tagi wersji stabilnej lub z końcówką -dev. Nowy numer na latest wymaga pasujących notatek docs/releases i braku istniejącego tagu. Sam zielony wynik workflow może oznaczać tylko sprawdzenie numeru. Obecna kolejność obejmuje lint, testy, build, push obrazu, próby uruchomienia po digest na obu architekturach i zależne od wyniku utworzenie wydania. [Project page](../.github/workflows/website.yml) publikuje stronę ręcznie lub po zmianach wskazanych ścieżek na latest. Zapis dokumentacji na dev nie publikuje wydania.

## Uzgodniony model docelowy • jeszcze niewdrożony

| Gałąź | Tag obrazu | Zastosowanie |
|---|---|---|
| dev | `:dev` | Rozwój, przegląd zmian i testy automatyczne |
| beta | `:beta` | Publiczne testy przez minimum 7 dni |
| rc | `:rc` | Kandydat do wydania przez kolejne minimum 7 dni |
| latest | `:latest` | Stabilny obraz po przejściu obu etapów |
| Tag Git wydania | `:<wersja>` | Niezmienny punkt powrotu |

W standardowym cyklu liczymy minimum 14 dni od udostępnienia bety. Prace na dev mogą trwać dalej. Zamrozić zestaw funkcji kandydata. Upływ czasu bez przeprowadzenia testu nie stanowi dowodu jakości.

## Propozycja techniczna do uzgodnienia przed zmianą workflow

1. Oddzielić CI dla dev i PR od zadań publikujących. Testy zmian bez dostępu do publikacji. Kontrolować też build strony i przykłady dokumentacji, jeśli dotyczą zmiany.
2. Przypiąć SHA, wersję docelową i zależności. Zbudować raz wieloarchitekturowy obraz pod tymczasowym identyfikatorem. Zapisać digest manifestu i identyfikatory architektur. Sprawdzić start, stronę, API, ikony, hosty i trwałość konfiguracji na amd64 i arm64.
3. Po sukcesie oznaczyć ten sam digest jako beta. W metadanych wydania zapisać źródłowy commit, digest, dokładny czas rozpoczęcia etapu, wyniki CI i uwagi testerów. Nie wpisywać nazwy kanału na stałe do binariów, jeżeli zmuszałoby to do przebudowy.
4. Po pierwszym tygodniu testów i zamknięciu blokujących usterek promować sprawdzony commit i digest do rc. Po drugim tygodniu porównać digest, zebrać wyniki i uzyskać decyzję właściciela. Nie pobierać w tym celu bieżącego czubka dev.
5. Przy błędzie zatrzymać promocję, naprawić na dev, dodać test regresji. Proponowana reguła dla zmiany obrazu to nowy digest i ponowny cykl od bety. Zmiana samej dokumentacji wymaga potwierdzenia, że artefakt się nie zmienił.
6. Przyjąć tag wersji oraz latest dopiero po weryfikacji. Zastąpić dzisiejsze automatyczne przebudowanie na latest mechanizmem promocji, wykluczyć drugą publikację z tagu lub ręcznego uruchomienia. Sprawdzić, że wersja archiwalna nie została nadpisana. Opublikować dwujęzyczne notatki, GitHub Release, stronę i w przyszłości demo.
7. Zweryfikować odczyt tagów z rejestru i dostępność strony. Zachować poprzedni digest. W razie problemu wstrzymać promocje, sprawdzić zgodność konfiguracji, wskazać poprzedni działający obraz i odnotować wycofanie. Ścieżka pilnych poprawek wymaga osobnego uzgodnienia. Nie zakładać samoczynnego skrócenia testów.

## Kryteria próby przed wdrożeniem

Przećwiczyć na izolowanym przykładzie sukces, nieudany start na jednej architekturze, zmianę dev podczas bety, błąd w rc, równoległy przebieg i powtórzenie istniejącego wydania. W każdym negatywnym scenariuszu dotychczasowe latest ma pozostać bez zmian. Potwierdzić zgodność digestów beta, rc i wydania. Dopiero po akceptacji zmieniać workflow i tworzyć gałęzie.
