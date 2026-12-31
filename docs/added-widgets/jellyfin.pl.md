[English](jellyfin.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Jellyfin / Emby

![Jellyfin / Emby](images/jellyfin.pl.webp)

To samo dla Jellyfin i Emby. Zwykła lista odtwarzania jest wtedy wyłączona, więc nic nie pokazuje się podwójnie.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/jellyfin/): adres, klucz i liczby zostają te same.

## Co pokazuje

| Część             | Co pokazuje                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| Liczby (`fields`) | `movies`, `series`, `episodes`, `songs`                                                                              |
| Teraz odtwarzane  | plakat, tytuł, odcinek, osoba, urządzenie, pauza, transkodowanie, postęp i pozostałe minuty; odświeżane co 15 sekund |
| Ostatnio dodane   | filmy i odcinki z plakatami i czasem dodania; sześć albo tyle, ile ustawisz                                          |

## W SPDpage

1. W Jellyfin otwórz **Panel > Klucze API** i dodaj klucz; w Emby **Settings > API Keys**.
2. Ustaw **Widget** na **Jellyfin** albo **Emby**, wpisz adres i klucz. Dla Jellyfin 10.12 i nowszych ustaw `version` na `2`.
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - Jellyfin:
        widget:
          type: jellyfin
          url: http://192.168.1.10:8096
          key: TWOJ_KLUCZ
          version: 2 # Jellyfin 10.12 i nowsze
          extended: true
          showCount: 8 # opcjonalnie, na początku 6, najwyżej 10
```

Pole **Ile ostatnio dodanych pokazywać** w formularzu (`showCount`) ustala, ile tytułów jest w Ostatnio dodanych, filmy i seriale razem. Automatycznie pokazuje sześć, a gdy na kaflu jest miejsce, więcej.

## W oryginalnym Homepage

Liczby i to, co jest odtwarzane, pochodzą z widgetów [Jellyfin](https://gethomepage.dev/widgets/services/jellyfin/) i [Emby](https://gethomepage.dev/widgets/services/emby/) z Homepage. Ostatnio dodane tytuły odczyta `customapi`; plakaty wymagają kodu SPDpage.

```yaml
- Media:
    - Jellyfin:
        icon: jellyfin.png
        href: http://192.168.1.10:8096
        widgets:
          - type: jellyfin
            url: http://192.168.1.10:8096
            key: TWOJ_KLUCZ
            version: 2 # Jellyfin 10.12 i nowsze
            enableBlocks: true
            enableNowPlaying: true
            enableUser: true
          - type: customapi # ostatnio dodane
            url: http://192.168.1.10:8096/Items?SortBy=DateCreated&SortOrder=Descending&Recursive=true&IncludeItemTypes=Movie,Episode&Fields=DateCreated&Limit=5
            headers:
              Authorization: MediaBrowser Token="TWOJ_KLUCZ"
            refreshInterval: 600000
            display: dynamic-list
            mappings:
              items: Items
              name: Name
              label: DateCreated
              format: relativeDate
```

W Emby adres zaczyna się od `/emby/Items`, a nagłówek to `X-Emby-Token: TWOJ_KLUCZ`.

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
