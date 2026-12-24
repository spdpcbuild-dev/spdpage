[English](integrations.md) | **Polski**

# Dodane integracje (widżety)

Z czym łączy się SPDpage poza widżetami z Homepage. Widżety samego Homepage opisuje jego [dokumentacja](https://gethomepage.dev/widgets/) (po angielsku).

| Integracja                                        | Gdzie widać             | Co daje                                                        | Czego wymaga                        |
| ------------------------------------------------- | ----------------------- | -------------------------------------------------------------- | ----------------------------------- |
| [NetMap](#netmap)                                 | kafel usługi            | urządzenia w sieci: wszystkie, aktywne, nieaktywne; opóźnienie | klucz API                           |
| [Hosty z Beszela](#hosty-z-beszela)               | panel hostów            | procesor, pamięć, temperatura, czas pracy, każdy dysk          | login i hasło                       |
| [Hosty z Glances](#hosty-z-glances)               | panel hostów            | to samo                                                        | adres i login, jeśli jest ustawiony |
| [Pogoda po miejscowości](#pogoda-po-miejscowości) | wiersz pod nazwą strony | pogoda dla miejscowości znalezionej po nazwie                  | niczego                             |

## Widżety usług

### NetMap

[NetMap](https://github.com/xoriin/NetMap) prowadzi mapę i spis urządzeń w sieci oraz sprawdza, które odpowiadają. SPDpage wymaga wersji NetMapa z kluczami API (zgodność sprawdzona z kodem 1.8.3).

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

## Panel hostów

Oba źródła ustawia się w **Edytuj > Hosty i dyski > Dodaj host**. Hostów może być do 10, a każdy jest zawsze widoczny albo schowany pod przyciskiem **Pozostałe hosty**. Gdy host nie odpowiada, strona podaje powód.

### Hosty z Beszela

Dla maszyn, które pilnuje już hub [Beszel](https://beszel.dev/). Niczego nie trzeba instalować.

1. **Źródło danych:** Beszel. **Adres:** strona Beszela, np. `http://192.168.1.10:8090`.
2. **Użytkownik** i **Hasło** konta w Beszelu. Konto logowane tylko przez GitHuba lub Google nie ma hasła, więc załóż zwykłe i udostępnij mu system.
3. **Nazwa systemu w Beszelu**, dokładnie taka, jaką pokazuje Beszel.
4. **Dyski:** puste pole pokazuje wszystkie.

```yaml
# hosts.yaml
- Mini PC:
    type: beszel
    url: http://192.168.1.10:8090
    username: ja@example.com
    password: TWOJE_HASLO
    system: minipc
    disks: # opcjonalnie, pod nazwami z Beszela
      - /
      - path: Filmy
        group: Dyski USB
```

Agent Beszela zgłasza tylko dysk systemowy, dopóki nie dopiszesz w nim pozostałych. W Dockerze podłącz folder z każdego dysku, z nazwą do wyświetlenia po podwójnym podkreśleniu, i uruchom agenta ponownie:

```yaml
volumes:
  - /mnt/disk1/.beszel:/extra-filesystems/sdb1__Filmy:ro
```

Gdy agent działa jako usługa systemowa, ustaw `EXTRA_FILESYSTEMS=/mnt/disk1__Filmy`. Więcej w [dokumentacji Beszela](https://beszel.dev/guide/additional-disks) (po angielsku).

### Hosty z Glances

Dla dowolnej maszyny, na której działa [Glances](https://github.com/nicolargo/glances) w trybie serwera:

```bash
docker run -d --name glances --restart unless-stopped \
  --network host --pid host \
  -v /:/rootfs:ro \
  -e GLANCES_OPT="-w" \
  nicolargo/glances:latest
```

Potem dodaj host ze **Źródłem danych:** Glances i adresem `http://IP-MASZYNY:61208`.

```yaml
# hosts.yaml
- Raspberry Pi:
    type: glances
    url: http://192.168.1.11:61208
    version: 4
    disks: # opcjonalnie
      - path: /rootfs
        name: System
```

Glances pokazuje dane systemu każdemu, kto ma dostęp do tego portu, więc nie wystawiaj go do internetu.

## Widżety nagłówka

### Pogoda po miejscowości

Same widżety pogody pochodzą z Homepage. SPDpage dodaje wyszukiwanie miejscowości, więc nie trzeba znać współrzędnych. **Edytuj > Widgety nagłówka > Dodaj widget nagłówka**, wybierz **Pogoda (Open-Meteo, bez klucza)**, wpisz miejscowość, naciśnij **Szukaj**, stuknij właściwą i zapisz. Nazwy pochodzą z [Open-Meteo](https://open-meteo.com/) i GeoNames, więc do wyszukiwania SPDpage potrzebuje internetu.
