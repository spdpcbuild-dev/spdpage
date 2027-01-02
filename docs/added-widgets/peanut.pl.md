[English](peanut.md) | **Polski**

# PeaNUT

SPDpage rozszerza istniejącą integrację z PeaNUT. Domyślna zawartość podstawowego kafelka to napięcie wejściowe i wyjściowe (V), obciążenie UPS (%) i moc oddawana (moc czynna, W), jeśli UPS je raportuje. Dotychczas zapisany wybór pól, w tym naładowanie baterii i stan, nadal działa. Moc pozorna w VA nie zastępuje mocy czynnej.

Włącz **Widok rozszerzony**, aby zobaczyć raportowane parametry. Każdy obsługiwany pomiar ma osobny przełącznik: pozostały czas pracy na baterii, napięcie, pojemność, prąd, temperaturę i naładowanie baterii wraz z progami, napięcia, częstotliwości, prądy i moce wejściowe/wyjściowe, moce nominalne w W i VA, sprawność UPS, temperaturę, alarmy i autotest, producenta, model, numer seryjny, firmware i sterownik. Numer seryjny jest domyślnie wyłączony. Wartości widoczne na podstawowym kafelku nie są powtarzane. Brakujące lub niepoprawne wartości są pomijane, rzeczywiste zero jest wyświetlane.

Cztery niezależnie włączane wykresy na żywo (obciążenie UPS, napięcie wejściowe, napięcie wyjściowe i moc oddawana) prezentują rzeczywiste udane odczyty podczas działania SPDpage, także przy zamkniętym podglądzie. Korzystają z globalnego trybu wykresów i interwału. Na żywo zachowują do 60 rzeczywistych próbek, a w trybie 24 godzin maksymalnie jedną próbkę na minutę; zaczynają się puste i nie tworzą starszych pomiarów. Publiczny endpoint pomiarowy PeaNUT udostępnia bieżące wartości, nie historię; wykresy historyczne samego PeaNUT wymagają dodatkowo skonfigurowanego odczytu z InfluxDB. SPDpage nie wymaga tego dostępu i zachowuje próbki przy zamknięciu i ponownym otwarciu podglądu, ale nie po pełnym przeładowaniu dashboardu.

## Konfiguracja

```yaml
widget:
  type: peanut
  url: http://peanut.example:8080
  key: ups
  username: reader # jeżeli skonfigurowano
  password: TWOJE_HASLO
  extended: true
  peanutDetails: battery.runtime,battery.voltage,ups.power,device.mfr,device.model
  peanutCharts: ups.load,input.voltage,output.voltage
```

Pominięcie `peanutDetails` wybiera przydatne domyślne szczegóły: naładowanie baterii, szacowany czas pracy, stan UPS i częstotliwości wejściową oraz wyjściową. Pozostałe pola, w tym numer seryjny, mają niezależne przełączniki. Wartość `none` odznacza wszystkie. Domyślnie `peanutCharts` nie zaznacza żadnych wykresów. Opcje są nazwami zmiennych NUT rozdzielonymi przecinkiem i można je zapisywać przy użyciu przełączników edytora.

Skonfigurowany endpoint UPS jest odpytywany tylko do odczytu przy użyciu dotychczasowych danych dostępowych widgetu PeaNUT. Nie ma możliwości sterowania fizycznym UPS. Dostępne pola zależą od sprzętu i sterownika NUT. Zobacz [dokumentację API PeaNUT](https://github.com/Brandawg93/PeaNUT) i [definicje zmiennych NUT](https://networkupstools.org/docs/user-manual.chunked/_variables.html). Opcje rozszerzone są specyficzne dla SPDpage.

Wykresy korzystają z globalnego trybu (Na żywo / Ostatnie 24 godziny) i interwału w Ustawienia strony > Globalne ustawienia wykresów. Zmiana trybu lub interwału natychmiast odświeża otwarty wykres; wyświetlany interwał odpowiada ustawionej częstotliwości, w tym 1 s. Źródło może aktualizować wartości rzadziej. Tryb 24 h zachowuje jedynie rzeczywiste próbki z działającego dashboardu, maksymalnie jedną na minutę. Brak danych historycznych nie jest uzupełniany fikcyjnymi wartościami.
