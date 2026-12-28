# Bloki wdrożeniowe SPDpage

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


## 1.0.7-dev — poprawki odbiorowe — 28.12.2026, 21:37 CET

- Kod: [`8f1ec5d1dac1c8315e80d42b703a35a6f9001e55`](https://github.com/spdpcbuild-dev/spdpage/commit/8f1ec5d1dac1c8315e80d42b703a35a6f9001e55)
- [CI 52380624613](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52380624613) — **nie uruchamiać tego bloku: publikacja zablokowana przez zmianę HEAD wyłącznie w dokumentacji; zastąpiony blokiem 21:54 CET**. Kod, 18 prób Chromium, 23 testy celowane i 7 testów ustawień zaliczone lokalnie. Bieżące poprawki suwaka oraz podstrony/ikony nie wymagają modyfikacji konfiguracji użytkownika.
- Poniższy blok ma bramkę CI: `gh run watch --exit-status` musi zakończyć się sukcesem, inaczej skrypt aktualizacji nie uruchomi się. Wymaga działającego GitHub CLI. Nie jest deklaracją ukończonego CI ani wdrożenia na NASTY.

```bash
( set -euo pipefail; SHA=8f1ec5d1dac1c8315e80d42b703a35a6f9001e55; gh run watch 52380624613 -R spdpcbuild-dev/spdpage --exit-status --interval 10; tmp=$(mktemp); trap 'rm -f -- "$tmp"' EXIT; curl -fsSL "https://raw.githubusercontent.com/spdpcbuild-dev/spdpage/$SHA/scripts/deploy-local-dev.sh" -o "$tmp"; bash -n "$tmp"; bash "$tmp" "$SHA" )
```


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
