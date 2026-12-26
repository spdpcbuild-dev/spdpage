# Wdrożenie 1.0.7-dev • zadania i odbiór

[Harmonogram](PLAN-1.0.7.md) określa okna czasowe. [Rejestr](TASKS.md) wskazuje osoby prowadzące. Każdy etap kończymy zapisem SHA, zakresu testu, wyniku i ograniczeń. Stan „przygotowane” oznacza dostępny kod lub opis do weryfikacji. Odbiór na lokalnej instancji wymaga osobnego potwierdzenia.

## Zakres 1.0.7

Zgodny z [planem](PLAN-1.0.7.md) z 26 grudnia 2026. Wdrożenie u właściciela najwcześniej 13 stycznia 2027, jednym blokiem, gdy cała lista jest gotowa.

- [x] Powiadomienia i strony dla domowników w ustawieniach, przypinany panel ustawień.
- [ ] Poprawki z używania 1.0.6, także na prawdziwym telefonie.
- [ ] Diagnostyka i kontrolki stanu na kaflach (część 2).
- [ ] Bezpieczny pierwszy start i stabilizacja (część 6).
- [ ] Ciemne i jasne wersje własnych obrazków i ikon stron: czytelne w pięciu motywach, oryginał bez zmian.
- [ ] Skrypt ze skrótem na pulpity domowników: ponowne uruchomienie nie tworzy drugiego skrótu, da się go usunąć.
- [ ] Kanały beta i RC (A14): awans po 5 dniach, wstrzymanie przy usterce, „Pre-release”, informacja na stronie i w README. Próba bez wpływu na latest.
- [ ] Sześć języków, instrukcja PL i EN, notatki wydania, pełny lint i testy.

Części 3, 4 i 5 niżej to kryteria dla późniejszych wersji. Nie wstrzymują 1.0.7.

## 2. Diagnostyka i kontrolki • A08

Pierwsza część w [PR #1](https://github.com/spdpcbuild-dev/spdpage/pull/1). ChatGPT odpowiada za chronioną diagnostykę w głównych ustawieniach i model stanu. Claude odpowiada za kontrolki na kafelkach. Przed zmianą wspólnych komponentów pobrać dev po integracji PR.

- GET `/api/spdpage/diagnostics` korzysta z istniejącej blokady edycji. Odczyt obejmuje proces SPDpage, liczbę błędów składni lub odczytu pięciu plików YAML oraz czas najnowszej lokalnej kopii z katalogu automatycznych kopii. Brak pliku jest pomijany. Wynik zero nie gwarantuje prawidłowej konfiguracji usług.
- `src/spdpage/diagnostics.js` klasyfikuje ostatni wynik. `widget-monitor.js` przechowuje tylko typ i stan zamontowanych widżetów. Dwie instancje tej samej usługi dają dwa wpisy. Widok nie skanuje pozostałych stron i nie odpytuje ponownie integracji.
- Raport JSON zawiera wersję, architekturę, czas pracy procesu, pamięć RSS, licznik błędów YAML, dostępność kopii oraz tablicę typów i stanów. Nie dodawać nazw, adresów, kluczy, ścieżek, treści błędów ani danych gracza.

| Kod | Kontrolka do wykonania | Próba odbiorowa |
|---|---|---|
| pending | niebieska | pierwszy odczyt w toku |
| empty | szara | brak danych po zakończeniu odczytu |
| ok | zielona | pusta lista kontenerów lub poprawny odczyt po awarii |
| expiry | żółta | PSN zwraca od 0 do 7 dni ważności, brak daty nie wyzwala ostrzeżenia |
| auth | czerwona | problem z kluczem PSN lub rozpoznany status 401/403 |
| down | czerwona | błąd transportu albo odpowiedź błędna jednej z usług Kubernetes |

### Kolejna część A08 • Claude i ChatGPT

1. Claude podłącza opcjonalną kontrolkę do wspólnego modelu. Kliknięcie, dotyk, Enter i spacja otwierają opis, Escape zamyka. Kontrolka ma nazwę dostępną dla czytnika. Zachować istniejący link odnowienia PSN i uniknąć powielania komunikatów.
2. ChatGPT dodaje czas ostatniej poprawnej odpowiedzi i ograniczoną historię kodów błędów. Aktualizować czas przy poprawnej odpowiedzi, także przy identycznej wartości. Nie odświeżać czasu przy renderowaniu. Po zmianie konta, hosta lub wylogowaniu usunąć stare dane. Nie pokazywać danych prywatnych po utracie uprawnień.
3. Na testowych odpowiedziach wymusić przejście działa → awaria → działa, w tym ponowne zamontowanie widżetu. Sprawdzić stan bez danych, czytelny wiek odczytu i automatyczny powrót bez przeładowania. Dopiero po odbiorze rozszerzać na dalsze integracje.

## 3. MikroTik Manager • A11 • wersja 1.0.8

- Najpierw ustalić wersję API i dostępne pola na zanonimizowanej próbce. Odczytywać dostępne informacje o modelu, RouterOS, uptime, CPU, RAM, temperaturze, WAN, DHCP i Wi-Fi. Ukrywać nieobsługiwane pola. Żadnych operacji zarządzania routerem.
- Zweryfikować pełną i częściową odpowiedź, brak dostępu, timeout, powrót oraz widok mobilny. HBM i UPS według czasu. Rozszerzenie Proxmox wymaga oceny.

## 4. Wykrywanie kontenerów • A09 • wersja 1.0.9

ChatGPT przygotowuje odczyt Portainera przez backend. Claude buduje podgląd propozycji. Przed implementacją uzgodnić proponowany format pojedynczego wyniku.

```json
{
  "sourceId": "source-1",
  "environmentId": "env-1",
  "serviceKey": "project/service",
  "name": "Example",
  "url": null,
  "icon": null,
  "widget": null,
  "group": null,
  "decision": "suggest"
}
```

- Identyfikator obejmuje źródło, środowisko i logiczną usługę. Dla Compose użyć projektu i usługi, dla samodzielnych kontenerów ustalonej nazwy. Zmiana ID przy redeploy nie tworzy duplikatu. Konflikt oznaczyć do ręcznego rozstrzygnięcia.
- Klucz Portainera zostaje na serwerze. Nie zgadywać adresu reverse proxy. Przy braku URL użytkownik może wkleić adres. Zachować jego ikonę, istniejące skróty i decyzje ignorowania.
- Próba na danych syntetycznych obejmuje 61 aplikacji, dwa hosty, identyczne nazwy na różnych hostach, niedostępny host, redeploy i drugi odczyt. Anulowanie nie zmienia konfiguracji. Powtórne zatwierdzenie nie powiela wpisów.

## 5. Kreator • A09 • wersja 1.0.9

1. Udostępnić czystą instalację, import Homepage, odtworzenie i przykład. Wykrywanie jest opcjonalne, można je ponowić w ustawieniach.
2. Pokazać propozycje skrótów i widżetów. Pozwolić zmienić grupę, wyłączyć grupowanie lub pominąć pozycję. Zapis dopiero po podglądzie i potwierdzeniu.
3. Sprawdzić każdą ścieżkę, cofnięcie, przerwanie, ponowne otwarcie i konflikt po równoległej zmianie konfiguracji. Istniejące dane pozostają bez zmian po błędzie.

## 6. Dostęp i stabilizacja • A10, A03–A05 • ChatGPT

- Sprawdzić pierwszy start, blokadę zapisu, dobrowolne zapamiętanie sesji, wylogowanie urządzeń, utratę dostępu i nieudany zapis. Nie ujawniać sekretów w API, eksporcie ani logach. 2FA i GitHub OAuth są w planie 1.2.0.
- Porównać 1.0.6 z kandydatem w tym samym środowisku na zestawach 15/1, 61/2 i 200/10 (kafelki lub aplikacje / hosty). Zanotować czas startu, liczbę żądań, pamięć i reakcję interfejsu zgodnie z TASKS. Oddzielić zimny i ciepły start.
- Przed zamrożeniem sprawdzić różnice dev względem latest, autorstwo, testy i lokalny build. Zasymulować procedurę promocji bez publikacji. Decyzje o kanałach według [procedury](RELEASE-PROCESS.md). Demo GitHub Pages rozwijać równolegle.

## Diagnostyka w ramach wspólnego odbioru całej wersji dev

Po [lokalnym zbudowaniu obrazu z gałęzi dev](RELEASE-PROCESS.md) odtworzyć kontener dev z lokalnego obrazu bez ponownego pobrania. Potwierdzić SHA i wersję. Zachować poprzedni obraz do wycofania.

- [ ] Po zablokowaniu ustawień diagnostyka nie udostępnia danych ani raportu.
- [ ] Otworzyć Ustawienia → Diagnostyka na desktopie i telefonie. Sprawdzić odświeżanie oraz pustą listę bez aktywnych widżetów.
- [ ] Porównać PSN i Portainera z kafelkami. Sprawdzić pobrany JSON pod kątem prywatnych danych.
- [ ] Po zamknięciu i ponownym otwarciu nie ma duplikatów. Przypinanie panelu oraz ustawienia powiadomień i stron domowników nadal działają.
