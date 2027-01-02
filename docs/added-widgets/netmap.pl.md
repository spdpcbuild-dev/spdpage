[English](netmap.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# NetMap

![NetMap](images/netmap.pl.webp)

[NetMap](https://github.com/xoriin/NetMap) prowadzi mapę i spis urządzeń w sieci oraz sprawdza, które odpowiadają. SPDpage wymaga wersji NetMapa z kluczami API (zgodność sprawdzona z kodem 1.8.3).

## W SPDpage

**1. Utwórz klucz.** W NetMapie otwórz **Profile > API keys**, utwórz klucz i od razu go skopiuj: widać go tylko wtedy. Klucz ma prawa swojego właściciela, więc najlepiej założyć osobnego użytkownika z rolą **Viewer**, która pozwala tylko odczytywać.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót do NetMapa, w polu **Widget** wybierz **NetMap**, wpisz adres i klucz, zapisz.

To samo w `services.yaml`:

```yaml
- Sieć:
    - NetMap:
        icon: netmap.png
        href: http://192.168.1.10:8080
        widget:
          type: netmap
          url: http://192.168.1.10:8080
          key: nm_twoj_klucz_api
          fields: ["total", "online", "offline", "latency"] # opcjonalnie
```

| Pole        | Znaczenie                                      | Domyślnie |
| ----------- | ---------------------------------------------- | --------- |
| `total`     | wszystkie urządzenia w spisie, bez wyłączonych | tak       |
| `online`    | urządzenia, które odpowiadają                  | tak       |
| `offline`   | urządzenia, które nie odpowiadają              | tak       |
| `latency`   | średni czas odpowiedzi z ostatniej godziny     | tak       |
| `unhealthy` | urządzenia w innym stanie, niż oczekuje NetMap | nie       |
| `paused`    | urządzenia ze wstrzymanym sprawdzaniem         | nie       |

**Gdy nie działa:** `url` to adres samego NetMapa, bez `/api`. Klucz unieważniony, wygasły albo skopiowany nie w całości daje błąd 401: utwórz nowy. NetMap pozwala na 120 zapytań na minutę dla klucza, to z dużym zapasem wystarcza.

## W oryginalnym Homepage

Te same liczby przez widget `customapi`:

```yaml
- Sieć:
    - NetMap:
        icon: netmap.png
        href: http://192.168.1.10:8080
        widget:
          type: customapi
          url: http://192.168.1.10:8080/api/v1/monitoring/summary
          headers:
            X-API-Key: nm_twoj_klucz_api
          refreshInterval: 30000
          mappings:
            - field: total
              label: Urządzenia
              format: number
            - field: online
              label: Aktywne
              format: number
            - field: offline
              label: Nieaktywne
              format: number
            - field: avg_rtt_ms
              label: Opóźnienie
              format: float
              suffix: ms
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage netmap
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.

## Widok rozszerzony

Włącz **Widok rozszerzony**, aby zobaczyć monitorowane urządzenia z API tylko do odczytu `GET /api/v1/monitoring/devices`. Wybierz nazwy/ID po przecinku, limit 1–100 pozycji oraz niezależnie stan, IP, lokalizację, grupę, typ, kondycję, oczekiwany stan, średnie opóźnienie 24h, dostępność 24h/7 dni, ostatni pomiar, czas awarii i do dziesięciu ostatnich zwróconych pomiarów RTT. Brakujące odczyty są pomijane. Widget nie uruchamia testów.
