# SPDpage 1.0.7 • harmonogram i odpowiedzialność

Start 26 grudnia 2026 z dev `48800757`. Wersja robocza `1.0.7-dev`. Stabilna 1.0.6. [Wymagania wydawnicze i lokalny build](RELEASE-PROCESS.md) · [Zadania](TASKS.md) · [Zakres funkcji](ROADMAP.md).

## Jedno wdrożenie na dev

[Zakres i kryteria odbioru](WDROZENIE-1.0.7.md) • etapy poniżej organizują pracę zespołu. Zwykłe zmiany zbieramy w jednym zestawie na GitHubie. Właściciel otrzymuje jeden blok budowy na lokalnym serwerze z docelowego SHA dev i jedną listę prób dla całego zakresu. Nie zlecamy osobnych wdrożeń po każdym zadaniu lub PR. Tylko bardzo dużą zmianę można zaproponować do osobnego wdrożenia po wyjaśnieniu przyczyny.

## Etapy prac

| Kiedy | Etap | Prowadzenie i kryterium odbioru |
|---|---|---|
| 26–29.12.2026 | 1. Fundamenty i automatyzacja | ChatGPT • numer w package.json, notatki PL/EN, lint i testy na dev i PR, obrazy GHCR, przygotowanie kanałów beta i rc, kontrola źródła i wersji lokalnego obrazu, ochrona latest. Porównać wyniki z 2298 testami wydania 1.0.6. Sprawdzić autora i committera. |
| 29.12.2026–03.01.2027 | 2. Stany i diagnostyka | Claude prowadzi kontrolki i podpowiedzi, ChatGPT diagnostykę. Wzajemny przegląd. Brak danych, dostępność, ostrzeżenia o tokenach, powrót usługi i oznaczony wiek ostatniego odczytu. Raport bez danych prywatnych. |
| 02–07.01 | 3. Widgety | Claude • MikroTik Manager w trybie odczytu. Sprawdzić w API model, RouterOS, uptime, CPU, RAM, temperatury, WAN, DHCP, Wi-Fi i status. HBM i UPS według czasu, Proxmox do oceny. |
| 03–10.01 | 4. Wykrywanie kontenerów | ChatGPT • odczyt Portainera i deduplikacja. Claude • ekran propozycji, wybór i grupowanie. Uzgodnić format danych przed integracją. Obsłużyć kolejne odczyty, własne ikony, wiele hostów, ignorowanie i redeploy. Dozzle, Caddy UI i etykiety URL są tematami rozpoznania poza warunkami wydania. |
| 06–10.01 | 5. Kreator | Claude prowadzi GUI, ChatGPT wspiera połączenie z wykrywaniem. Czysta instalacja, import, odtworzenie i przykład. Opcjonalne kroki, ponowne otwarcie, zatwierdzenie podglądu i brak wymuszonego grupowania. |
| 08–12.01 | 6. Dostęp i optymalizacja | ChatGPT z przeglądem Claude’a • pierwszy start, pamiętanie sesji, wylogowanie urządzeń, sekrety i odporność zapisu. Zmierzyć 15 kafli / 1 host, 61 aplikacji / 2 hosty oraz 200 kafli / 10 hostów według TASKS. |

Daty styczniowe i lutowe dotyczą 2027 roku. Obie strony aktualizują dokumentację i recenzują wzajemnie zmiany. Przed pracą wskazać w TASKS zakres, bazowe SHA i współdzielone pliki. Właściciel zatwierdza priorytety i awans stabilny. Przydział nie potwierdza rozpoczęcia pracy przez Claude’a.

## Okna testów i decyzje

Termin liczymy od uruchomienia uzgodnionego zestawu na lokalnej instancji dev. Tabela pokazuje przykład dla wdrożenia 13 stycznia 2027 i pełnych pięciu dni testów dev. Faktyczna data zależy od gotowości całego zakresu.

| Kiedy w przykładzie | Decyzja |
|---|---|
| 10–12.01 | Zamknięcie zakresu, przegląd i sprawdzenie CI |
| 13.01 | Jeden wspólny build i wdrożenie dev, zapis SHA i godziny uruchomienia |
| 17–18.01 | Po 4–5 dniach testów właściciel zatwierdza betę lub zwraca wersję do poprawek |
| 18.01–01.02 | Dłuższa beta lokalna i publiczna równocześnie, proponowane 14 dni od publikacji, możliwe wydłużenie |
| 01–06.02 | RC do 5 dni od publikacji, możliwa wcześniejsza decyzja po zakończeniu testów |
| do 06.02 w tym przykładzie | Decyzja właściciela o latest lub wstrzymanie wydania |

Nie promować automatycznie po upływie czasu. Przy błędzie blokującym zatrzymać awans. Zmiana funkcjonalna po zamrożeniu wymaga ponownego sprawdzenia poprawionego obrazu od bety. Zmiany kosmetyczne ocenić indywidualnie. Nie pobierać nowszego dev do zamrożonego kandydata. Szczegóły w [procedurze](RELEASE-PROCESS.md).

## Równolegle • demo na GitHub Pages

ChatGPT prowadzi analizę zależności 26–30.12, wariant statyczny 31.12–07.01, dane symulowane 08–12.01, edycję i lokalny zapis 13–17.01 oraz porównanie mobilne i desktopowe 18–21.01. Cel gotowości 22–23.01 przed planowaną promocją 24.01. Demo domyślnie odzwierciedla latest, osobny podgląd bety opcjonalny. Decyzja o publikacji osobno.

## Po tym cyklu • propozycje

1.0.8 • Dozzle, reverse proxy, rozszerzenie wykrywania i wyszukiwanie. 1.0.9 • 2FA, GitHub OAuth i dostęp. 1.1.0 • opcjonalny swobodny pulpit. 1.1.1 • widgety tymczasowe, pinezki i osobne układy mobilne. 1.2.0 • personalizacja, szablony i funkcje społecznościowe. Terminy i zakres kolejnych wersji pozostają do synchronizacji.
