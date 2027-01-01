[English](portainer.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Portainer

![Portainer](images/portainer.pl.webp)

Wszystkie środowiska tego Portainera z liczbą działających i wszystkich kontenerów, stackami i rozmiarem obrazów; niżej kontenery niezdrowe, restartujące się lub zatrzymane oraz zatrzymane stacki.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/portainer/): adres i klucz zostają te same, ale w widoku rozszerzonym liczniki sumują wszystkie widoczne środowiska Docker.

## Co pokazuje

| Część             | Co pokazuje                                                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Liczby (`fields`) | `running`, `stopped`, `total` ze wszystkich środowisk Docker w widoku rozszerzonym, z `env` w widoku podstawowym                                                                                       |
| Środowiska        | do dziesięciu: czy odpowiada, działające i wszystkie kontenery, stacki, rozmiar obrazów                                                               |
| Wymagają uwagi    | do ośmiu kontenerów niezdrowych, restartujących się, martwych, wstrzymanych lub zatrzymanych, ze stanem podanym przez Dockera, oraz zatrzymane stacki |

## W SPDpage

1. W Portainerze otwórz **My account > Access tokens**, dodaj token i od razu go skopiuj: widać go tylko wtedy. Kafel widzi te środowiska, które widzi właściciel tokenu.
2. Otwórz środowisko i odczytaj jego numer z adresu: w `#!/2/docker/dashboard` jest to `2`. ID obowiązuje w widoku podstawowym; widok rozszerzony sumuje wszystkie środowiska Docker dostępne dla tokenu.
3. Ustaw **Widget** na **Portainer** i wpisz adres, numer jako `env` oraz token.
4. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Narzędzia:
    - Portainer:
        widget:
          type: portainer
          url: https://192.168.1.10:9443
          env: 2
          key: ptr_TWOJ_TOKEN
          extended: true
```

**Warto wiedzieć:** darmowe wydanie Portainera nie podaje, które obrazy mają aktualizację; robi to kafel [Dozzle](dozzle.pl.md). Własny certyfikat, jak na porcie 9443, jest akceptowany.

## W oryginalnym Homepage

Liczby u góry kafla pochodzą z [widgetu Portainer](https://gethomepage.dev/widgets/services/portainer/) z Homepage: użyj tej samej konfiguracji bez `extended`. Listy pod nimi da się zrobić widgetem `customapi`; `2` to numer środowiska:

```yaml
- Narzędzia:
    - Portainer:
        icon: portainer.png
        href: https://192.168.1.10:9443
        widgets:
          - type: portainer
            url: https://192.168.1.10:9443
            env: 2
            key: ptr_TWOJ_TOKEN
          - type: customapi # środowiska i ich działające kontenery
            url: https://192.168.1.10:9443/api/endpoints
            headers:
              X-API-Key: ptr_TWOJ_TOKEN
            refreshInterval: 60000
            display: dynamic-list
            mappings:
              name: Name
              label: Snapshots.0.RunningContainerCount
          - type: customapi # niezdrowe kontenery
            url: https://192.168.1.10:9443/api/endpoints/2/docker/containers/json?all=1&filters=%7B%22health%22%3A%5B%22unhealthy%22%5D%7D
            headers:
              X-API-Key: ptr_TWOJ_TOKEN
            refreshInterval: 60000
            display: dynamic-list
            mappings:
              name: Names.0
              label: Status
              limit: 8
          - type: customapi # zatrzymane kontenery
            url: https://192.168.1.10:9443/api/endpoints/2/docker/containers/json?all=1&filters=%7B%22status%22%3A%5B%22exited%22%5D%7D
            headers:
              X-API-Key: ptr_TWOJ_TOKEN
            refreshInterval: 60000
            display: dynamic-list
            mappings:
              name: Names.0
              label: Status
              limit: 8
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
