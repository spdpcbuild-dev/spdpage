# SPDpage • przekazanie prac dla Claude’a i ChatGPT

26 grudnia 2026 • gałąź dev • stan przed dodaniem dokumentacji `535204a` • wersja 1.0.6

**Zakres bieżącego zlecenia obejmuje inwentaryzację, audyt i dokumentację.** W tym etapie nie zmieniamy kodu, konfiguracji, workflow, gałęzi wydawniczych, obrazów ani strony. Zapisy poniżej nie oznaczają wdrożenia ani zgody na publikację.

## Od czego zacząć

1. [Audyt i mapa kodu](AUDIT-1.0.6.md) zawierają porównanie z Homepage, wyniki CI i ryzyka.
2. [Ustalenia produktowe](ROADMAP.md) definiują zakres i kryteria odbioru. [Proces wydań](RELEASE-PROCESS.md) opisuje stan obecny oraz docelowy.
3. [Podział zadań](TASKS.md) wskazuje kolejność, zakres odpowiedzialności i sposób weryfikacji. Przed rozpoczęciem zadania sprawdź jego status oraz bieżący stan origin/dev.

## Co ma pozostać bez zmian

SPDpage służy do podglądu danych i otwierania aplikacji. Użytkownik zarządza układem swojego pulpitu. Serwerami, kontenerami, proxy i kopiami infrastruktury zarządza w odpowiednich narzędziach. Wzorcowy scenariusz to wklejenie adresu z Caddy UI i uzyskanie gotowego skrótu z ikoną w około 10 sekund. Autodetekcja ma skrócić tę drogę i pozostać opcjonalna.

Claude kontynuuje wcześniej uzgodniony zakres i kolejność wydań. W README przy tym stanie kodu w planach widnieje MikroTik Manager. W otwartych issues i PR nie znaleziono pełnego harmonogramu. Jeżeli istnieje osobny plan Claude’a, zachować go i powiązać z listą zadań. Nie przypisywać tych propozycji do konkretnych numerów wersji bez decyzji właściciela. Swobodny pulpit jest późniejszym etapem.

## Podział pracy

- **Właściciel projektu** ustala priorytety, akceptuje funkcje i wydania. Weryfikuje zachowanie w swoim środowisku. Przykłady publiczne mają używać danych fikcyjnych.
- **ChatGPT / Codex** wykonał porównanie drzew, przegląd kluczowych modułów i kontrolę istniejących wyników CI. Proponowane dalsze prowadzenie prac obejmuje automatyzację testów, pomiary, obsługę wydań, separację zmian względem Homepage i demo.
- **Claude** prowadzi dotychczasowe prace nad funkcjami, interfejsem i widgetami. Przy kolejnej sesji prosimy o wskazanie prac w toku i plików współdzielonych w TASKS. Podział przyszłych prac wymaga uzgodnienia z Claude’em.
- **Wspólnie** rozwijamy kreator, autodetekcję, stany widgetów, logowanie i docelowo tryb pulpitu. Dla każdej zmiany jedna osoba odpowiada za implementację, druga za przegląd. Koordynacja odbywa się przez repozytorium.

## Jak uniknąć kolizji

Przed pracą pobrać aktualne origin/dev, sprawdzić różnice i otwarte PR. W TASKS podać prowadzącego, zakres plików, SHA bazowe oraz plan testów. Dla przyszłych prac programistycznych używać krótkiej gałęzi od dev z PR do dev. Uzgodnić edycję wspólnych rejestrów, tłumaczeń, strony głównej i workflow. Nie nadpisywać cudzych commitów ani nie używać force push. W razie kolizji połączyć zmiany i powtórzyć testy na wspólnym stanie.

Po pracy dopisać wynik, SHA lub PR, faktycznie uruchomione testy, ograniczenia i następny krok. Nie publikować adresów prywatnych, konfiguracji użytkowników, haseł, tokenów ani surowych logów. Dokumentację techniczną rozwijać w zakresie modyfikacji po forku. Zasady publicznych kontrybucji pozostają zgodne z [CONTRIBUTING](../CONTRIBUTING.md).
