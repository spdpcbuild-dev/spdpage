# SPDpage • uzgodnienia produktowe z 26 grudnia 2026

[Przekazanie prac](HANDOVER.md) · [Audyt](AUDIT-1.0.6.md) · [Zadania](TASKS.md) · [Wydania](RELEASE-PROCESS.md)

Dokument opisuje kierunek rozwoju. Kolejność, zakres i terminy wersji od 1.0.7 do 1.2.0 określa [wspólny plan](PLAN-1.0.7.md). Każdy kanał ma osobny obraz GHCR. Dla dev, beta i rc wymagamy też lokalnej budowy z odpowiadającej gałęzi GitHub według [procedury](RELEASE-PROCESS.md). Warianty techniczne i przykładowe wartości wymagają sprawdzenia przed wdrożeniem.

## Zasada przewodnia

SPDpage zbiera informacje z homelabu, prezentuje je na jednym pulpicie i prowadzi do właściwych aplikacji. Użytkownik może zmieniać pulpit z GUI, zachowując możliwość pracy w plikach YAML Homepage. System ma być samodzielny, bez obowiązkowego konta w chmurze, telemetrii, zewnętrznej bazy lub kolejnych wymaganych kontenerów. Integracje z infrastrukturą mają charakter odczytowy. Nie dodajemy sterowania kontenerami, restartów, zarządzania aktualizacjami, zmian reverse proxy, okien serwisowych ani obsługi incydentów.

## Kreator i wykrywanie aplikacji

Rozwinąć obecny kreator. Zachować łatwą ścieżkę ręczną, import Homepage i możliwość pominięcia kroków opcjonalnych. Przygotować przykładową konfigurację kreatora. Docelowy przebieg obejmuje język i motyw, bezpieczną inicjalizację ustawień, wybór instalacji czystej, importu, kopii lub przykładu, wybór źródeł, podgląd grup i zatwierdzenie. Proponowany cel dla prostego scenariusza to mniej niż pięć minut bez edycji YAML.

1. Zacząć od Portainera i wybranych środowisk. Zezwolić na świadome użycie skonfigurowanego połączenia. Nie ujawniać tokenu w przeglądarce. Dozzle ocenić osobno. Beszel i Glances służą m.in. do konfiguracji hostów. Bezpośrednie źródło Docker pozostaje opcją do oceny.
2. Przy pierwszym odczycie oraz okresowo po instalacji rozpoznawać kontener, usługę, stos, host, ikonę i dostępny widget. Częstotliwość konfigurowalna. Zmiana ID po aktualizacji nie może tworzyć duplikatu. Uwzględnić kilka instancji, różne hosty, repliki oraz stosy z bazą, workerem i cache. Ukryte elementy pomocnicze da się pokazać.
3. Preferować adres jawnie wybrany przez użytkownika. Jeśli dostępne, proponować URL z etykiety, np. dev.dozzle.url, lub z jednoznacznego dopasowania trasy reverse proxy. Sam port nie określa domeny HTTPS. Integrację z Caddy/Caddy UI poprzedzić oceną możliwości odczytu bez dostępu administracyjnego. Przy braku pewności pozostawić pole do wklejenia linku.
4. Wykorzystać mechanizm porządkowania zakładek. Dla każdej pozycji pokazać źródło, nazwę, URL, ikonę, kategorię i proponowany typ. Pozwolić dodać zakładkę, skrót na pulpicie, widget, kombinację elementów, zmodyfikować lub zignorować. Możliwe grupowanie automatyczne, własne albo brak grup. Później uwzględnić także tryb pulpitu.
5. Zapisać dopiero zaakceptowane propozycje. Zachować własne ikony, nazwy, układ i listę ignorowanych. Brak kontenera, niedostępność źródła lub zatrzymanie usługi nie usuwa skrótów. Przy wymaganej autoryzacji widgetu wskazać brakujące ustawienia.
6. Po pierwszym starcie dyskretnie pokazywać nowe aplikacje, dostępny widget dla skrótu lub możliwą zmianę adresu. Unikać ponawiania tej samej sugestii. Sprawdzić również powiadomienia o wersji SPDpage i problemie z kopią własnej konfiguracji. Zachować istniejące alerty hostów.

**Odbiór:** przykładowy zestaw 61 aplikacji na dwóch hostach, w tym powtórzone nazwy, zmiana ID, błędne połączenie, ponowne wykrycie, ignorowanie i ręcznie zmieniona ikona. Kolejny odczyt nie zmienia zatwierdzonego pulpitu bez zgody.

## Widgety, błędy i diagnostyka

- Opcjonalna kontrolka z tekstem lub ikoną uzupełniającą kolor. Zielony oznacza poprawne działanie, żółty ostrzeżenie, czerwony niedostępność, szary nieznany stan. Niebieski podczas pobierania jest opcją do oceny. Unikać migotania.
- Kliknięcie, dotyk lub klawiatura otwierają krótkie objaśnienie. Gdy wiadomo, że token wygasa, podać liczbę dni i właściwy link do odnowienia według wzorca PSN. Gdy terminu nie znamy, nie zgadywać. Rozróżniać błąd autoryzacji, brak konfiguracji i niedostępność.
- Zamiast surowego błędu API pokazać spokojny komunikat „Usługa chwilowo niedostępna”. Jeżeli zachowujemy ostatnie dane, podać ich wiek. Po powrocie usługi przywrócić normalny widok. Awaria jednego widgetu nie może blokować innych.
- Wstępna diagnostyka w ustawieniach ma obejmować wersje SPDpage i bazy, architekturę, czas działania, stan konfiguracji, połączeń i ostatniej kopii, ostatnie błędy i dostępność aktualizacji. Rozważyć zużycie pamięci i raport do zgłoszeń po anonimizacji i podglądzie. Bez kluczy, adresów prywatnych i pełnej konfiguracji.

## Tryb pulpitu • po obecnie zaplanowanych wydaniach

Zachować klasyczny układ sekcji z automatycznym wypełnianiem. Dodać opcjonalny swobodny pulpit z pustymi przestrzeniami, dowolnym położeniem i skalowaniem kafelków, opcjonalnymi grupami oraz samodzielnymi ikonami z linkiem. Przesuwanie i zmiana rozmiaru uchwytami mają działać myszą i dotykiem. Po ponownym otwarciu układ ma przetrwać. Ustalić zachowanie przy kolizjach i na węższym ekranie, w tym niezależny układ mobilny. Zmiana trybu ma zachować klasyczną konfigurację.

- Treść korzysta z dostępnego miejsca. Mały widget World of Tanks pokazuje najważniejsze liczby i mniej pojazdów. Powiększenie odsłania dalsze pozycje bez utraty ustawień. Unikać uciętych wierszy.
- Pinezka pozwala zakotwiczyć element na stałe. Rozróżnić trwałość i blokadę przesuwania, a szczegół interakcji sprawdzić w prototypie.
- Można wyciągnąć tymczasowy wykres CPU z Beszela, ustawić czas, przypiąć go przed upływem terminu lub zamknąć. Po terminie znika wyłącznie tymczasowy widok. Zatrzymać związane z nim odświeżanie. Przykładowe czasy to 5, 15, 30 minut, 1 lub 2 godziny, własny termin albo koniec sesji.
- Do rozważenia w dalszym etapie pozostają kolory sekcji, harmonogram motywów, import i eksport motywów, współdzielone szablony oraz tryb kiosk. Nie są warunkiem wdrożenia pulpitu.

## Dostęp i kopie

Zabezpieczyć pierwsze ustawienie hasła, zachowując możliwość publicznego w sieci lokalnej podglądu z chronioną edycją. Rozwinąć lokalne logowanie o wybór zapamiętania, czas sesji i wylogowanie urządzeń. Zaplanować opcjonalne 2FA z odzyskiwaniem dostępu oraz OAuth GitHub dla ustawień z jawną listą uprawnionych kont. Zweryfikować migrację obecnych sesji i możliwość działania bez usług zewnętrznych. Ochrona odczytu, OIDC, integracje z Authelia lub Authentik i pełne role użytkowników pozostają do odrębnej decyzji. Zachować proste strony dla domowników.

Kopie dotyczą wyłącznie konfiguracji SPDpage. Utrzymać ręczny eksport i import, historię, szyfrowanie sekretów, harmonogram, retencję i podgląd przywracania. Sprawdzić odtworzenie w pustej instancji. Nie planujemy obowiązkowej kopii przed każdą aktualizacją ani budowania systemu kopii infrastruktury. Pełne kopie to obszar HBM. Można opisać współpracę obu projektów.

## Pozostałe propozycje

- MikroTik Manager pozostaje w planie README. Oceniać rozszerzenia HBM, Beszela, UPS (NUT/PeaNUT), Gitea, Cloudflare, Caddy, Uptime Kuma, Proxmox i NetMap po sprawdzeniu dostępnych widgetów. SPDcontrol jest odległą możliwością bez terminu i zależności wydawniczych.
- Rozwinąć Quick Launch o wyszukiwanie skrótów, zakładek, hostów, widgetów, ustawień i instrukcji, np. Ctrl+K. Akcje dotyczą wyłącznie SPDpage i respektują dostęp.
- Zachować logo, hasło, pięć motywów i ich interaktywny podgląd. Do oceny pozostają zestaw materiałów marki, grafiki do udostępniania, czytelność, kontrast, spójność formularzy, animacje z ograniczeniem ruchu, dostępność WCAG 2.2 AA i pomiar wydajności strony.

## GitHub Pages i demo

Zostajemy przy GitHub Pages bez osobnej domeny. Planowana ścieżka `/spdpage/demo/` z przyciskiem „Wypróbuj demo”. Priorytetem jest możliwość samodzielnego przeklikania aplikacji. Osobna seria filmów instruktażowych nie jest potrzebna do uruchomienia dema.

Współdzielić rzeczywiste komponenty aplikacji, motywy, języki, formularze i edytor. Wariant statyczny potrzebuje osobnego źródła danych w przeglądarce, ponieważ strona dziś używa logiki serwerowej. Symulować hosty, stany, historię i integracje. Każdy odwiedzający edytuje własny lokalny przykład z resetem. Nie przyjmować prawdziwych tokenów i nie łączyć się z infrastrukturą. Przy zmianach wersji sprawdzić zgodność zapisanych danych. Automatycznie budować demo wraz ze stabilnym wydaniem. Porównać przepływy, zrzuty desktopowe i mobilne oraz czasy interakcji z wersją self-hosted. Nie deklarować zgodności 1:1 przed pomiarem.

Przykłady do selekcji obejmują homelab, multimedia, smart home, gry, rodzinę, sieć i backup. Strona może uzupełnić demo o przykładowe konfiguracje, wyszukiwarkę dokumentacji, czytelniejszy numer wydania, statystyki i publiczną roadmapę po akceptacji.

## Instrukcje i społeczność

Dokumentować własne rozszerzenia, API, edytor, motywy, widgety, tłumaczenia, integracje, testy, wydania i miejsca styku z bazą. Dla funkcji niezmienionych linkować do Homepage. Sprawdzać zgodność generowanej instrukcji, linków, ilustracji i YAML. Uzupełniać przykłady, komunikaty, zmienne, aktualizację, powrót i migrację. Instrukcje platformowe publikować jako sprawdzone dopiero z dowodem dla konkretnej wersji. Nie obiecywać stuprocentowej zgodności na podstawie samego opisu lub odpowiedzi modelu.

Preferowana galeria to wątek na forum SPD PC z odnośnikiem ze strony. Pierwszy wpis właściciela ma pokazywać zanonimizowane widoki telefonu i komputera, konfigurację, zastosowania i zaproszenie do dyskusji. Dotychczasowe kanały obejmują LinkedIn, Facebook i YouTube z rolkami. Reddit według planu właściciela najwcześniej 24 stycznia 2027 po sprawdzeniu zasad wybranej społeczności. Bez automatycznej publikacji.

Do późniejszej decyzji pozostają Discussions, szablony zgłoszeń i PR, zasady społeczności, publiczny nabór testerów, tłumaczenia, motywy i głosowania. Uszanować obecny status CONTRIBUTING i prywatną ścieżkę zgłoszeń z SECURITY.md.
