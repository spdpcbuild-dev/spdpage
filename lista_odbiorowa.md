# Lista odbiorowa SPDpage 1.0.7-dev

Data: 28.12.2026, 22:32 CET. Kod [`0192dfe062d9a6293fc1004f2ee4d75558104ecd`](https://github.com/spdpcbuild-dev/spdpage/commit/{SHA}). [CI 52387006045](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52387006045) — success wszystkich wymaganych zadań (2444/2444, 11/11, Chromium, pomiary, AMD64/ARM64, publikacja). Manifest: sha256:5d37f22faa3e6aecb3b6ec2694d9e5ab3b06c9fe82e4978b4f9305e1e7892d0f. Aktualizacja: [bloki.md](bloki.md).

**Odbiór właściciela oczekuje.** Termin planowany awansu DEV do publicznej bety: 31.12.2026, po potwierdzonym odbiorze właściciela. Nie awansować bez akceptacji. Testy destrukcyjne, first setup i deprovisioning wyłącznie na kontrolowanej kopii lub osobnej instancji.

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
- [ ] Po potwierdzonym odbiorze (plan właściciela: 31.12.2026) zatwierdź awans do publicznej beta. Proces beta/RC osobno weryfikowany; brak automatycznej publikacji stabilnej.

**28.12, 22:43:** właściciel potwierdził wygląd menu ustawień na żywo; pozostałe kryteria nie są jeszcze oznaczone jako zaliczone.

**28.12, 23:03:** poprawka separatorów `6bea39b8034f60bbfea471918efb5ceecab2f5ea` — CI success. [ ] Sprawdź poziome wyrównanie separatorów różnych grup, dla zawijanych nagłówków i wariantu ikon; tekst może mieć dwie linie. Sprawdź rozmiary desktop/mobile. Odbiór właściciela oczekuje.

**28.12, 23:08 CET:** właściciel potwierdził po aktualizacji: „SPDpage separatory rowno”. [x] Odbiór wizualny wyrównania separatorów. Pozostałe warunki odbioru odrębne.
