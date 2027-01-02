[English](hbm.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# HBM

![HBM](images/hbm.pl.webp)

[HBM](https://github.com/spdpcbuild-dev/hbm) (HomeLab Backup Manager) wykonuje i pilnuje kopii Borg z wielu maszyn.

## W SPDpage

**1. Utwórz klucz.** W HBM otwórz **Ustawienia > Homepage**, wygeneruj klucz i od razu go skopiuj: widać go tylko wtedy. Pozwala jedynie odczytać poniższe liczby, bez nazw maszyn i plików.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót do HBM, w polu **Widget** wybierz **HBM**, wpisz adres i klucz, zapisz.

```yaml
- Kopie:
    - HBM:
        icon: https://hbm.example.com/icons/hbm.png
        href: https://hbm.example.com
        widget:
          type: hbm
          url: https://hbm.example.com
          key: twoj_klucz_api
          fields: ["passed", "warning", "failed", "alarms"] # opcjonalnie
```

Domyślnie widać kopie udane (`passed`), z ostrzeżeniem (`warning`) i nieudane (`failed`) z liczby dni ustawionej na pulpicie HBM oraz alarmy (`alarms`). Dostępne są też `hosts`, `queued` i `schedules`.

**Gdy nie działa:** `url` to adres samego HBM, bez `/api`. Błąd 401 oznacza zły albo unieważniony klucz: wygeneruj nowy.

## Opcjonalna historia obserwowanych parametrów

Widok standardowy jest domyślny. W edytorze wybierz widok rozszerzony i włącz osobno dowolny z siedmiu wykresów: udane, ostrzeżenia, nieudane, alarmy, hosty, kolejka i harmonogramy. Pola kompaktowe pozostają niezależne, a układ 4+3 pozostaje zachowany po wybraniu wszystkich siedmiu liczników.

```yaml
extended: true
metricHistory: hbm.passed,hbm.failed,hbm.queued
```

Wykres wykorzystuje wyłącznie istniejącą odpowiedź `/api/widget/homepage` i obserwowane zmiany w otwartej sesji przeglądarki. Nie wykonuje dodatkowych zapytań, nie pobiera historii zadań, hostów ani plików i nie uruchamia kopii ani odtwarzania. Brakujące liczniki ze starszych wersji HBM pozostają niedostępne, a rzeczywiste zero jest poprawnym odczytem. Wyniki kopii są zbiorczymi licznikami dla zakresu dni skonfigurowanego w HBM, nie historią poszczególnych zadań. Odświeżenie strony lub wyłączenie wykresu kończy historię sesji. Zobacz [historię obserwowanych parametrów](../metric-history.pl.md).

## W oryginalnym Homepage

Te same cztery liczby przez widget `customapi`:

```yaml
- Kopie:
    - HBM:
        href: https://hbm.example.com
        widget:
          type: customapi
          url: https://hbm.example.com/api/widget/homepage
          headers:
            X-API-Key: TWOJ_KLUCZ_API
          refreshInterval: 60000
          mappings:
            - field: passed
              label: Udane
            - field: warning
              label: Ostrzeżenia
            - field: failed
              label: Nieudane
            - field: alarms
              label: Alarmy
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage hbm
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.

Po włączeniu siedmiu wartości w widoku standardowym cztery równe pola wyników są nad trzema równymi polami infrastruktury zarówno na komputerze, jak i telefonie. Długie etykiety zawijają się w swoim polu, bez zmiany kolejności i szerokości sąsiadujących liczników. Dopiero rzeczywiście wąski kafel przechodzi na mniejsze, zrównoważone rzędy. Wspólny układ standardowy obejmuje także pozostałe kompaktowe liczniki; listy i wykresy rozszerzone pozostają bez zmian.

Klucz o ograniczonym zakresie udostępnia wyłącznie powyższe siedem liczników; nie oferuje historii poszczególnych zadań ani API magazynów. Zobacz [obsługę widoków rozszerzonych kopii zapasowych](backup-details.pl.md) dla pozostałych aplikacji.
