# Lista odbiorowa SPDpage 1.0.7 — stabilna

Data: 28.12.2026, 23:36 CET. Kod [`134b52803fc7c7b41d9281e84415a416d5a4a645`](https://github.com/spdpcbuild-dev/spdpage/commit/134b52803fc7c7b41d9281e84415a416d5a4a645). [CI 52397850546](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52397850546) — lint, 2444/2444 testów, 11/11 offline polityka wydania, Chromium, pomiary, AMD64/ARM64 oraz publikacja. Manifest: sha256:be2ab29fd570c658a221fce205b7d564f3869e863cfbbbe623a1481df2ac3041. Aktualizacja: [bloki.md](bloki.md).

**Odbiór właściciela:** wygląd menu i separatory zostały wcześniej potwierdzone. Właściciel wyraźnie zatwierdził wydanie stabilne 1.0.7 bez beta/RC, pozostawiając ewentualne hotfixy po wdrożeniu. Nie oznacza to pełnego wielodniowego testu na jego hoście. Poniższa lista pozostaje do sprawdzenia; testy destrukcyjne, first setup i deprovisioning tylko na kontrolowanej kopii lub osobnej instancji.

## Dashboard, wygląd i urządzenia
- [ ] Po aktualizacji sprawdź wersję i wszystkie dotychczasowe sekcje, widgety, zakładki, konfigurację i konto. Nie pojawiają się duplikaty ani puste luki.
- [ ] W ustawieniach menu: Wygląd i użytkowanie, Automatyzacja i powiadomienia, Administracja, Informacje. Każda pozycja otwiera swoją podstronę; bez obcięcia tekstu, w panelu przypiętym i pływającym oraz mobilnie.
- [ ] Zmień rozmiar i pozycję okna ustawień i edycji, zamknij/otwórz, przeładuj, przypnij/odepnij, zmniejsz okno przeglądarki. Geometria niezależna, telefon nie nadpisuje desktopu.
- [ ] W edycji grupy usług włącz „Ukryj na stronie głównej”, zapisz i przeładuj: sekcja nie zostaje wyrenderowana, brak luki, konfiguracja i kolejność zachowane. Wyłącz suwak i sprawdź powrót w tym samym miejscu. Zwijanie nie jest ukrywaniem.
- [ ] Zmień motyw i tapetę, sprawdź ikony/obrazy w jasnym i ciemnym motywie oraz przełączniki. Zweryfikuj telefon (320–390 px), tablet i desktop.
- [ ] Strony domowników: pusta strona prowadzi do właściwej konfiguracji, wybór motywu u dołu działa per strona i nie zmienia głównego dashboardu. Sprawdź skrót Windows (powtórzenie nie tworzy duplikatu). Własny układ domownika niezależny.

## Zakładki i automatyzacja
- [ ] Suwak edycji zakładek w każdym używanym trybie (menu, okno, klasyczne, mobile) włącza wyłącznie zakładki. Zielony status widoczny przez cały tryb, czerwony wygasa po ok. 5 s; brak aktywacji całej strony. Po wyłączeniu ołówki/uchwyty znikają.
- [ ] Edytuj pojedynczą zakładkę, nazwę, URL, skrót, ikonę, grupę i komentarz IP:port; zmień kolejność. Sprawdź kopiowanie/adres, długie przytrzymanie mobilne oraz zachowanie ręcznych zmian po ponownym skanie.
- [ ] Na obu hostach wykryj nowy kontrolny wpis CaddyUI: poprawny FQDN i IP:port, jedno automatyczne dodanie do właściwej grupy, bez proponowania nazw DNS. Ponowny skan nie tworzy dubli/nie nadpisuje ręcznych ustawień. Brak zmian w Caddy/AdGuard.
- [ ] Propozycje zakładek i widżetów — jedna podstrona ustawień, zakładki u góry, widżety poniżej poziomego separatora, bursztynowe wyróżnienie; akceptuj/odrzuć propozycję, sprawdź licznik i brak powtórnego dodania. Automatyzacja zawiera ustawienia, nie listę zdarzeń.
- [ ] Powiadomienia: bieżące problemy u góry, zdarzenia automatyzacji poniżej. Bez akcji edycji, zmiany grupy i zapisu. Ustawienia powiadomień osobno, sprawdź progi, kanały i test powiadomień na bezpiecznej próbce.
- [ ] Na kontrolnym kontenerze przetestuj wykrycie, zniknięcie po skonfigurowanym upływie czasu, sprzątanie i odzyskanie. Nie usuwa ręcznych zakładek ani usług podczas awarii źródła, restartu lub niepełnego skanu.

## Widżety, bezpieczeństwo i stabilność
- [ ] Diagnostyka: PSN, Portainer, poprawne odczyty, czas ostatniej poprawnej odpowiedzi, komunikaty w przypadku błędu i odzyskanie po powrocie. Raport bez prywatnych danych. Podpowiedź końcowego ukośnika przy bazowym URL widgetu, bez modyfikacji istniejących adresów.
- [ ] Przełącz PL/EN/DE/FR/ES/IT; sprawdź ustawienia, opcje, formularze i widżety (w szczególności HBM podczas zmiany bez przeładowania). Własne etykiety pozostają niezmienione.
- [ ] Sprawdź logowanie i istniejące hasło. Osobna czysta instancja: inicjalizacja z lokalnym kodem, zabezpieczona edycja, brak obcej modyfikacji. Nie resetuj istniejącego konta w celu testu.
- [ ] Kopia i odtworzenie konfiguracji na oddzielnej instancji, bez utraty ustawień i konfiguracji używanych widżetów. Dłuższy test odświeżania, wydajności i stabilności. Zgłoś regresje z krokiem odtworzenia.
- [ ] Po aktualizacji sprawdź wersję 1.0.7 i zgłaszaj regresje w postaci hotfixów; standardowe bramki kolejnych wydań pozostają bez zmian.

**28.12, 22:43:** właściciel potwierdził wygląd menu ustawień na żywo; pozostałe kryteria nie są jeszcze oznaczone jako zaliczone.

**28.12, 23:03:** poprawka separatorów `6bea39b8034f60bbfea471918efb5ceecab2f5ea` — CI success. [ ] Sprawdź poziome wyrównanie separatorów różnych grup, dla zawijanych nagłówków i wariantu ikon; tekst może mieć dwie linie. Sprawdź rozmiary desktop/mobile. Odbiór właściciela oczekuje.

**28.12, 23:08 CET:** właściciel potwierdził po aktualizacji: „SPDpage separatory rowno”. [x] Odbiór wizualny wyrównania separatorów. Pozostałe warunki odbioru odrębne.


**28.12.2026, 23:38 CET — odbiór uruchomienia:** właściciel potwierdził, że pobrał stabilny obraz SPDpage 1.0.7 z GHCR i kontener uruchomił się poprawnie na jego środowisku. To potwierdzenie pobrania i startu (nie pełnego odbioru funkcjonalnego). Powiadomienia aktualizatora i pozostałe punkty listy nie są jeszcze potwierdzone.

**28.12, 23:41 CET:** [x] Właściciel potwierdził na żywej stronie, że przełączenie języka zmienia również język interfejsu na screenshotach. Odnotowano osobno sukces Pages; pełne przeklikanie wszystkich wariantów motywów na opublikowanej stronie pozostaje niepotwierdzone.
