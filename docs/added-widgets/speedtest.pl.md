[English](speedtest.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Speedtest Tracker

Zwykły widget pokazuje pobieranie, wysyłanie i ping z ostatniego pomiaru. W widoku rozszerzonym pod nim pojawia się historia, od najnowszego pomiaru.

## Konfiguracja

1. W Speedtest Tracker utwórz token API z uprawnieniem `results:read`.
2. W edytorze widgetu SPDpage wpisz adres bazowy bez końcowego ukośnika, wybierz **wersję 2** widgetu i wprowadź token.
3. Włącz **Rozszerzony**, następnie wybierz **Liczbę ostatnich pomiarów** od 1 do 10, co jeden (domyślnie 5).

```yaml
widget:
  type: speedtest
  url: http://speedtest.host.or.ip
  version: 2
  key: TWOJ_TOKEN
  extended: true
  showCount: 5
```

Każdy wynik pokazuje ID, status, nazwę i ID serwera, pobieranie/wysyłanie (Mbit/s), ping (ms), utratę pakietów (%) oraz czas, o ile API je udostępnia. Brak danych oznacza kreska; nieudane i nieukończone wyniki pozostają widoczne. Serwer odczytuje wybraną liczbę najnowszych wyników przez [API wyników Speedtest Tracker](https://docs.speedtest-tracker.dev/api/responses/results), używając tokenu tylko do odczytu. Nie uruchamia nowych testów ani nie zmienia wyników.

Zwykły widget nadal obsługuje starszą wersję 1. Historia wymaga wersji 2, korzystającej z aktualnego API Trackera. Rozszerzona historia jest funkcją SPDpage, której nie ma w oryginalnym widgecie Homepage.
