# SPDpage • plan 1.0.7 i kolejnych wersji

Wspólny plan z 26 grudnia 2026. Łączy oba wcześniejsze plany i zastępuje poprzedni harmonogram. Stabilna jest 1.0.6, na dev powstaje 1.0.7. [Wydania](RELEASE-PROCESS.md) · [Zadania i osoby prowadzące](TASKS.md) · [Kryteria odbioru](WDROZENIE-1.0.7.md) · [Kierunek](ROADMAP.md)

## Cykl życia wersji

Wydania stabilne dzieli od 30 do 60 dni, najczęściej około półtora miesiąca. W tym czasie mieści się praca nad wersją i co najmniej 25 dni testów:

1. **Od wydania do dev:** spokojne używanie nowej wersji, zbieranie uwag i praca nad następną. Bez wdrożeń u właściciela co kilka dni.
2. **Dev:** jedno wdrożenie pełnej wersji, minimum 10 dni.
3. **Beta:** 5 dni, potem automatycznie RC.
4. **RC:** minimum 10 dni, publicznie.
5. **Latest:** za zgodą właściciela.

Szczegóły w [drodze wersji](RELEASE-PROCESS.md#droga-wersji-dev-beta-rc-latest).

- Jedna wersja to jeden temat i kilka większych zmian, zamiast wielu małych wydań.
- Od wdrożenia dev nic nowego nie wchodzi do wersji, tylko poprawki. Co nie jest gotowe, przechodzi do następnej.
- Poza kolejką wychodzi tylko poprawka błędu, który psuje stronę, konfigurację lub bezpieczeństwo. Bierze następny numer, a tematy przesuwają się o jeden.
- Daty to najwcześniejsze terminy. Spóźniona wersja przesuwa następne, a odstęp nie spada poniżej 30 dni.

## Terminy

Wszystkie daty dotyczą 2027 roku.

| Wersja | Temat | dev u właściciela | beta | RC | latest najwcześniej | Od poprzedniej |
|---|---|---|---|---|---|---|
| 1.0.7 | Spokój i diagnostyka | 13.01 | 23.01 | 28.01 | 07.02 | 43 dni |
| 1.0.8 | MikroTik i rozszerzone kafle | 23.02 | 05.03 | 10.03 | 20.03 | 41 dni |
| 1.0.9 | Wykrywanie aplikacji i kreator | 13.04 | 23.04 | 28.04 | 08.05 | 49 dni |
| 1.1.0 | Jeden widok, koniec klasycznego | 08.06 | 18.06 | 23.06 | 03.07 | 56 dni |
| 1.1.1 | Hosty i powiadomienia | 27.07 | 06.08 | 11.08 | 21.08 | 49 dni |
| 1.1.2 | Kopie, szukanie i motywy | 31.08 | 10.09 | 15.09 | 25.09 | 35 dni |
| 1.1.3 | Dom i sieć na kaflach | 05.10 | 15.10 | 20.10 | 30.10 | 35 dni |
| 1.2.0 | Konta domowników | 23.11 | 03.12 | 08.12 | 18.12 | 49 dni |

## Zakres

### 1.0.7 • Spokój i diagnostyka

- Poprawki z używania 1.0.6, także na prawdziwym telefonie.
- Powiadomienia i strony dla domowników w ustawieniach, przypinany panel ustawień. Gotowe na dev.
- Diagnostyka PSN i Portainera z raportem bez danych prywatnych (A08, PR #1).
- Kontrolka stanu na kaflu: działa, ostrzeżenie, brak dostępu, brak danych. Spokojny komunikat zamiast błędu API i wiek ostatniego odczytu.
- Bezpieczne ustawienie pierwszego hasła, bez zmian dla obecnych instalacji.
- Ciemne i jasne wersje także dla własnych obrazków i ikon stron.
- Skrypt, który dodaje skrót do strony na pulpity komputerów domowników.
- Kanały beta i RC z automatycznym awansem i informacją o RC (A14).

### 1.0.8 • MikroTik i rozszerzone kafle

- MikroTik Manager przez REST API RouterOS 7, tylko odczyt, w zwykłym i rozszerzonym wyglądzie.
- Rozszerzone kafle Sonarr, Radarr, Lidarr i Seerr: co nadchodzi, co się pobiera, prośby.
- Kontrolka stanu na kolejnych widgetach.

### 1.0.9 • Wykrywanie aplikacji i kreator

- Propozycje skrótów z Portainera, z możliwością zmiany, pominięcia i ignorowania. Nic nie zapisuje się bez zgody, a własne ikony i układ zostają.
- Kreator: czysta instalacja, import, odtworzenie z kopii albo przykład. Wykrywanie jest w nim krokiem do pominięcia.
- Zapowiedź końca widoku klasycznego na stronie i lista tego, czego brakuje w nowym.

### 1.1.0 • Jeden widok, koniec klasycznego

- Jeden widok zamiast dwóch. Stare pliki YAML działają dalej, widgety `resources` i `glances` przechodzą do panelu hostów.
- Przejęcie nowszego Homepage, jeśli wyjdzie.
- Wyraźniejszy podział własnego kodu i kodu Homepage tam, gdzie dziś się zderzają.

### 1.1.1 • Hosty i powiadomienia

- Historia hostów z 7 i 30 dni oraz prognoza zapełnienia dysku.
- Powiadomienia o aplikacjach, nie tylko o hostach, z ciszą nocną.

### 1.1.2 • Kopie, szukanie i motywy

- Automatyczna kopia konfiguracji także poza ten dysk.
- Ctrl+K szuka w skrótach, hostach, notatkach i ustawieniach.
- Eksport i import własnego motywu jednym plikiem.

### 1.1.3 • Dom i sieć na kaflach

- Home Assistant: wybrane czujniki i stany, tylko odczyt.
- Rozszerzone kafle AdGuard Home, Uptime Kuma i Speedtest Tracker. UPS i Proxmox po ocenie.
- Porządki przed 1.2: szybkość, klawiatura, czytniki ekranu, dokumentacja.

### 1.2.0 • Konta domowników

- Każdy domownik loguje się i widzi swoją stronę, a właściciel całość. Projekt do akceptacji przed 1.1.3.
- Zapamiętanie sesji, wylogowanie urządzeń, opcjonalne 2FA i logowanie przez GitHub dla właściciela.

### Później, bez daty

- Swobodny pulpit: dowolne położenie i rozmiar kafli, pinezki, widoki tymczasowe, osobny układ na telefonie. Kandydat na 1.3.0, najpierw prototyp.
- Odczyt adresów z reverse proxy, szablony, tryb kiosk, kolory sekcji.

## Prace nad 1.0.7

| Kiedy | Co | Kryterium |
|---|---|---|
| do 30.12 | Automatyzacja i PR #1 | Testy na dev i PR zielone, diagnostyka włączona do dev |
| 30.12–05.01 | Kontrolki stanu i komunikaty | Przejście działa → awaria → działa bez przeładowania, obsługa dotyku i klawiatury |
| 04–08.01 | Pierwszy start, ikony, skrypt ze skrótem | Obecne instalacje bez zmian, brak sekretów w API i logach |
| 04–10.01 | Kanały beta i RC (A14) | Próba awansu bez wpływu na latest |
| 10–12.01 | Zamknięcie zakresu | Przegląd, sześć języków, instrukcja, pomiary według TASKS |
| 13.01 | Jeden blok wdrożenia dla właściciela | Zapis SHA i godziny uruchomienia, początek 10 dni |

Wykrywanie kontenerów i kreator (A09) przechodzą do 1.0.9, a MikroTik Manager (A11) do 1.0.8. Rozpoznanie i uzgodnienie formatu danych można prowadzić wcześniej, na osobnej gałęzi.

## Równolegle • demo na GitHub Pages

Statyczne demo z danymi zmyślonymi powstaje niezależnie od wydań i nie blokuje żadnego z nich. Decyzja o publikacji osobno.
