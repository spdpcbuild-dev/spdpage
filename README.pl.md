[English](README.md) | **Polski**

<img src="public/spdpage/logo.svg" width="96" alt="">

# SPDpage

Własna strona startowa dla homelabu: motywy, edycja z przeglądarki i monitoring wielu maszyn.

SPDpage to **zmodyfikowana wersja [Homepage](https://github.com/gethomepage/homepage)**, wydzielona z wydania 2.11.0 w dniu 24.12.2026. To niezależny projekt, niezwiązany z autorami Homepage i przez nich nie firmowany. Zobacz [NOTICE.md](NOTICE.md) (po angielsku).

> **Stan: wczesny rozwój.** Do wersji 1.0 zostaw sobie dotychczasowy kontener Homepage.

![SPDpage z motywem Nebula](docs/screenshots/desktop-nebula.webp)

<table>
  <tr>
    <td width="25%"><img src="docs/screenshots/mobile-orbit.webp" alt="Orbit"><br>Orbit</td>
    <td width="25%"><img src="docs/screenshots/mobile-services.webp" alt="Usługi"><br>Usługi</td>
    <td width="25%"><img src="docs/screenshots/mobile-settings-theme.webp" alt="Ustawienia"><br>Ustawienia</td>
    <td width="25%"><img src="docs/screenshots/mobile-editor-shortcut.webp" alt="Edycja skrótu"><br>Edycja skrótu</td>
  </tr>
</table>

[Wszystkie zrzuty ekranu](docs/screenshots.md): motywy, style ikon, ustawienia i formularze, na komputerze i telefonie. Dane na zrzutach są zmyślone.

## Co dodaje

- **Motywy** z podglądem na żywo: Nebula, Orbit, Glass albo oryginalny wygląd. Motyw to folder z kolorami, tapetą i ikonami.
- **Edycja w przeglądarce:** skróty, opcje widżetów usług z Homepage, sekcje, zakładki, hosty i całe pliki. Zapis trafia do tych samych plików YAML i można go cofnąć.
- **Panel hostów:** do 10 maszyn z procesorem, pamięcią, temperaturą, czasem pracy i dyskami, odczytywanych lokalnie, z [Beszela](https://beszel.dev/) albo z [Glances](https://github.com/nicolargo/glances). Zobacz [Monitoring wielu maszyn](#monitoring-wielu-maszyn).
- **Formularze zamiast YAML-a** dla pogody (wyszukiwanie miejscowości), zegara, wyszukiwarki i ustawień strony, z linkami do stron, które wydają klucze API
- **Sześć języków:** polski, angielski, niemiecki, hiszpański, francuski i włoski, do wyboru w ustawieniach
- **Około 4900 ikon aplikacji** w obrazie, dobieranych automatycznie do nowego skrótu
- **Kopia zapasowa** i przywracanie w jednym pliku ZIP; hasła i klucze tylko zaszyfrowane i tylko na życzenie
- Zakładki jako przyciski z listą nad hostami lub pod nimi albo klasycznie na dole strony
- Własna tapeta, zwijane sekcje, układ dopasowany do telefonu i komputera

Dotychczasowa konfiguracja Homepage działa bez zmian. Szczegóły: [docs/spdpage.md](docs/spdpage.md) (po angielsku).

## Monitoring wielu maszyn

Wszystko ustawia się w przeglądarce: **Edytuj > Hosty i dyski > Dodaj host**. SPDpage tylko odczytuje dane i niczego nie instaluje na innych maszynach.

| Źródło         | Do czego                                   | Co wpisać                                                |
| -------------- | ------------------------------------------ | -------------------------------------------------------- |
| **Ta maszyna** | maszyna, na której działa SPDpage          | ścieżki dysków podłączonych do kontenera                 |
| **Beszel**     | maszyny, które pilnuje już hub Beszel      | adres huba, login, hasło i nazwa systemu                 |
| **Glances**    | dowolna maszyna z Glances w trybie serwera | adres z portem 61208 oraz login, jeśli Glances go wymaga |

Dla każdego hosta widać, o ile podaje to źródło:

- użycie i obciążenie procesora, wolną i całkowitą pamięć, temperaturę z własnym progiem ostrzeżenia, czas pracy,
- każdy dysk z miejscem zajętym i całkowitym oraz progiem ostrzeżenia, pod własnymi nagłówkami, np. `[Archiwum]`,
- powód, gdy host nie odpowiada: zły login, zły adres, nieznana nazwa systemu albo zatrzymany agent.

Host może być zawsze widoczny albo czekać pod przyciskiem **Pozostałe hosty**.

### Dyski maszyny z Beszela

Agent Beszela sam zgłasza tylko dysk systemowy, pozostałe trzeba w nim dopisać. Gdy agent działa w Dockerze, podłącz folder z każdego dysku. Nazwa po podwójnym podkreśleniu to nazwa wyświetlana:

```yaml
volumes:
  - /mnt/disk1/.beszel:/extra-filesystems/sdb1__Filmy:ro
```

Gdy agent działa jako usługa systemowa, ustaw `EXTRA_FILESYSTEMS=/mnt/disk1__Filmy`. Potem zostaw w SPDpage pole **Dyski** puste, żeby zobaczyć wszystkie, albo wypisz wybrane pod tymi nazwami. Te linie są gotowe do skopiowania w formularzu hosta. Więcej w [dokumentacji Beszela](https://beszel.dev/guide/additional-disks) (po angielsku).

### Dyski maszyny z Glances

Jeśli Glances działa w Dockerze, podłącz do niego system plików maszyny (`-v /:/rootfs:ro`). Jej dyski pojawią się wtedy jako `/rootfs/...`. Pełne polecenie jest w [docs/spdpage.md](docs/spdpage.md#add-a-second-host). Nie wystawiaj portu Glances do internetu.

## Plany na 1.0

- widżety NetMap i MikroTik Manager
- obraz Dockera dla amd64 i arm64

Wszystko, co SPDpage przejmuje bez zmian, opisuje [dokumentacja Homepage](https://gethomepage.dev/) (po angielsku).

## Uruchomienie ze źródeł

```bash
pnpm install
mkdir -p config
pnpm dev
```

Otwórz http://localhost:3000.

## Budowanie obrazu Dockera

```bash
docker build -t spdpage:dev .
docker run --name spdpage -p 3000:3000 \
  -e HOMEPAGE_ALLOWED_HOSTS=localhost:3000 \
  -v /sciezka/do/config:/app/config spdpage:dev
```

Nie wystawiaj strony do internetu bez reverse proxy z logowaniem albo VPN-u.

## Wsparcie

SPDpage tworzy po godzinach jedna osoba. Jeśli Ci się przydaje, możesz [postawić mi kawę](https://buymeacoffee.com/spdpc) ☕. Projekt, na którym bazuje, wesprzesz na stronie [Homepage](https://github.com/gethomepage/homepage).

## Licencja

[GPL-3.0](LICENSE), taka sama jak Homepage. Części SPDpage powstają z pomocą narzędzi AI.
