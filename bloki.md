# Bloki wdrożeniowe SPDpage

**Historia, nie używać.** Od 30 grudnia 2026 każdy obraz, także dev, buduje GitHub: [obraz dev](docs/PLAN.md#obraz-dev). Skrypty, o których mowa niżej, są tylko w dawnych commitach.

Każdy wpis: dokładna wersja, pełny SHA kodu, link do wyniku CI (z rozróżnieniem testów i publikacji) oraz gotowy blok aktualizacji. Bez sekretów i prywatnych ścieżek instalacji w repozytorium. Skrypt zachowuje konfigurację, wolumeny, nazwę kontenera i poprzedni obraz; odtwarza tylko SPDpage, bez Recreate w Portainerze.

## 1.0.7-dev — 28.12.2026, 20:48 CET

- Kod: [`cf55cc3705596e80c8ddabc0e9c71cccbfec3c35`](https://github.com/spdpcbuild-dev/spdpage/commit/cf55cc3705596e80c8ddabc0e9c71cccbfec3c35)
- [CI 52369763370](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52369763370) — **success**: lint, 2461/2461 testów (650 plików), 11/11 offline polityka wydania, build, 9 prób Chromium, trzy 60-sekundowe pomiary, start amd64/arm64 i publikacja dokładnego manifestu.
- Digest obu opublikowanych tagów `dev` i `1.0.7-dev`: `sha256:a03d0ca778003f5424bffe64fa389f402b8938c6727525911dd255d96dbeb57e`.
- Wykonaj na hoście z działającym istniejącym kontenerem `spdpage` korzystającym z lokalnego obrazu `spdpage:dev` i pojedynczego rzeczywistego manifestu Compose/Portainer. Skrypt sprawdza istniejący stack i mounty, zachowuje poprzedni obraz i prywatną kopię konfiguracji na hoście, buduje z dokładnego SHA i odtwarza wyłącznie tę usługę. Nie uruchamiano na hoście właściciela przez asystenta. Nie wykonuj na instalacji z innym układem bez dostosowania; skrypt przerwie przy niezgodności.

```bash
(
  set -euo pipefail
  SHA=cf55cc3705596e80c8ddabc0e9c71cccbfec3c35
  tmp=$(mktemp)
  trap 'rm -f -- "$tmp"' EXIT
  curl -fsSL "https://raw.githubusercontent.com/spdpcbuild-dev/spdpage/$SHA/scripts/deploy-local-dev.sh" -o "$tmp"
  bash -n "$tmp"
  bash "$tmp" "$SHA"
)
```

Po uruchomieniu ocenić funkcje na urządzeniach właściciela zgodnie z checklistą przekazaną w czacie. Nie oznacza automatycznej promocji na beta/RC/latest ani potwierdzenia rzeczywistego odbioru.


## 1.0.7-dev — poprawki odbiorowe, zweryfikowany build lokalny — 28.12.2026, 21:54 CET

- Kod: [`8f1ec5d1dac1c8315e80d42b703a35a6f9001e55`](https://github.com/spdpcbuild-dev/spdpage/commit/8f1ec5d1dac1c8315e80d42b703a35a6f9001e55).
- [CI 52380624613](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52380624613) — wynik ogólny **failure**: lint, 2462/2462 testów (650 plików), 11/11 offline polityka wydania, build aplikacji, 18 prób Chromium, trzy 60-sekundowe pomiary, budowa obrazu oraz start amd64 i arm64 **success**. Job publish zablokował się zgodnie z ochroną przed publikacją innego HEAD: bieżący HEAD `02eb200eee8bb642dc722058548ac7af51f30cdb` zawiera wyłącznie późniejsze zmiany dokumentacji.
- Przetestowany i opublikowany wyłącznie jako staging manifest `sha256:dc548caecc1019a70ce67710be24165aac4cb6a7ede8abf077383120b12ff3a5`, tag `staging-8f1ec5d1dac1c8315e80d42b703a35a6f9001e55-52380624613-1`; oba smoke testy pobrały dokładnie ten digest. Nie został promowany na tagi `dev` / `1.0.7-dev`. Nie jest to zielony wynik całego CI ani potwierdzenie wdrożenia na NASTY.
- Wykonaj zastępczy blok lokalnej kompilacji dokładnie wskazanego SHA, bez bramki publikacji, która nie dotyczy lokalnej budowy. Zachowane dotychczasowe warunki: istniejący zgodny stack, konfiguracja, wolumeny, nazwa kontenera i poprzedni obraz.
- Blok jest kumulatywną aktualizacją pełnego obrazu; na istniejącej zgodnej instalacji wystarcza **najnowszy zweryfikowany blok**, także po przerwie między wersjami. Nie uruchamiaj starszych bloków po kolei, chyba że przy konkretnym wydaniu wskazano wymagane migracje lub inne jawne warunki wstępne. Późniejsze wymaganie ukrywania sekcji pozostaje wyłącznie w planie i nie jest częścią tego obrazu.

```bash
(
  set -euo pipefail
  SHA=8f1ec5d1dac1c8315e80d42b703a35a6f9001e55
  tmp=$(mktemp)
  trap 'rm -f -- "$tmp"' EXIT
  curl -fsSL "https://raw.githubusercontent.com/spdpcbuild-dev/spdpage/$SHA/scripts/deploy-local-dev.sh" -o "$tmp"
  bash -n "$tmp"
  bash "$tmp" "$SHA"
)
```


## 1.0.7-dev — pełny kandydat DEV FINISH — 28.12.2026, 22:32 CET

- Kod [`0192dfe062d9a6293fc1004f2ee4d75558104ecd`](https://github.com/spdpcbuild-dev/spdpage/commit/0192dfe062d9a6293fc1004f2ee4d75558104ecd). [CI 52387006045](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52387006045) **success**: lint, 2444/2444 testów, 11/11 polityka wydania, build, rzeczywiste Chromium desktop/mobile, pomiary, AMD64/ARM64 i publikacja zgodnego manifestu `sha256:5d37f22faa3e6aecb3b6ec2694d9e5ab3b06c9fe82e4978b4f9305e1e7892d0f` w dev/1.0.7-dev.
- Najnowszy blok kumulatywny dla istniejącego NASTY. Zachowuje konfigurację, dane, istniejącą nazwę i mapowania, aktualizuje tylko SPDpage; nie uruchomiono na hoście właściciela. Nie powtarzaj starszych bloków. Odbiór po uruchomieniu według lista_odbiorowa.md, nie jest to zgoda na automatyczny awans do publicznej beta.

```bash
( set -euo pipefail; SHA=0192dfe062d9a6293fc1004f2ee4d75558104ecd; tmp=$(mktemp); trap 'rm -f -- "$tmp"' EXIT; curl -fsSL "https://raw.githubusercontent.com/spdpcbuild-dev/spdpage/$SHA/scripts/deploy-local-dev.sh" -o "$tmp"; bash -n "$tmp"; bash "$tmp" "$SHA" )
```

## 1.0.7-dev — separatory — 28.12.2026, 23:03 CET

Kod `6bea39b8034f60bbfea471918efb5ceecab2f5ea`, [CI 52392724620](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52392724620) success, oba obrazy i smoke AMD64/ARM64. Digest sha256:8ea0ed8523af3f4a0eea0fc1880afe14155d6b119db84bfc1ce4a162f9e660a2. Obraz `ghcr.io/spdpcbuild-dev/spdpage:1.0.7-dev`. Opis release niezmieniony. Najnowszy kumulatywny blok, nie powtarzać poprzednich.

```bash
( set -euo pipefail; SHA=6bea39b8034f60bbfea471918efb5ceecab2f5ea; tmp=$(mktemp); trap 'rm -f -- "$tmp"' EXIT; curl -fsSL "https://raw.githubusercontent.com/spdpcbuild-dev/spdpage/$SHA/scripts/deploy-local-dev.sh" -o "$tmp"; bash -n "$tmp"; bash "$tmp" "$SHA" )
```


## 1.0.7 — wydanie stabilne — 28.12.2026, 23:36 CET

- Kod wydania: [`134b52803fc7c7b41d9281e84415a416d5a4a645`](https://github.com/spdpcbuild-dev/spdpage/commit/134b52803fc7c7b41d9281e84415a416d5a4a645).
- [CI 52397850546](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52397850546): lint, 2444/2444 testy (650 plików), 11/11 offline polityka wydania, build, rzeczywiste próby Chromium i pomiary, start AMD64/ARM64 i promocja manifestu.
- Obraz GHCR: `ghcr.io/spdpcbuild-dev/spdpage:1.0.7` lub `latest`; oba mają digest `sha256:be2ab29fd570c658a221fce205b7d564f3869e863cfbbbe623a1481df2ac3041`.
- W już poprawionym YAML pozostaw istniejące mounty, port, zmienne i nazwę kontenera. Najbardziej powtarzalny wpis obrazu: `image: ghcr.io/spdpcbuild-dev/spdpage@sha256:be2ab29fd570c658a221fce205b7d564f3869e863cfbbbe623a1481df2ac3041`. Przed odtworzeniem wykonaj lokalną kopię konfiguracji.
- Poniższy skrypt działa na istniejącym stacku Compose/Portainer `spdpage`, gdy YAML wskazuje oficjalny stabilny tag lub powyższy digest. Weryfikuje mounty, porty, zmienne i etykiety obrazu, zachowuje poprzedni obraz i lokalną kopię konfiguracji, pobiera zweryfikowany manifest; odtwarza tylko SPDpage. Nie uruchamiano go na hoście właściciela przez asystenta. Przy niezgodności zatrzymuje się przed odtworzeniem.

```bash
(
  set -euo pipefail
  SHA=134b52803fc7c7b41d9281e84415a416d5a4a645
  DIGEST=sha256:be2ab29fd570c658a221fce205b7d564f3869e863cfbbbe623a1481df2ac3041
  tmp=$(mktemp)
  trap 'rm -f -- "$tmp"' EXIT
  curl -fsSL "https://raw.githubusercontent.com/spdpcbuild-dev/spdpage/$SHA/scripts/deploy-local-stable-1.0.7.sh" -o "$tmp"
  bash -n "$tmp"
  bash "$tmp" "$SHA" "$DIGEST"
)
```

Właściciel zatwierdził jednorazowe pominięcie beta/RC dla 1.0.7; dalszy odbiór i ewentualne hotfixy pozostają po jego stronie. Żadna kolejna wersja nie jest zwolniona ze zwykłych zasad wydań.
