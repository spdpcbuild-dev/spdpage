# Infrastructure gallery: observed metrics / Infrastruktura: obserwowane mierniki

**English**

Sixteen additional widget types, rendered by their genuine SPDpage React components and the pinned Homepage v2.11.0 compact components (commit 97a69822f95b7ca62e8f1b1e6f551875b92433c0). Each has four EN/PL × dark/light variants for each of the three views: native SPDpage standard, native SPDpage extended and pinned Homepage standard. The capture harness calls the real data hooks against fixture responses conforming to the upstream proxy contract used in the existing component tests; no live host or account is contacted.

| Widget | Extended observations |
|---|---|
| Synology DiskStation | Free disk space, CPU, RAM |
| QNAP | CPU, RAM, temperature, storage pool utilization |
| Gatus | Up/down targets, uptime |
| Healthchecks | Checks up/down |
| Arcane | Running/stopped containers, image updates |
| File Browser | Available and used storage |
| TP-Link Omada | Active devices, alerts |
| evcc | PV, grid, home and charger power |
| Prometheus | Up/down/total targets |
| Proxmox VE | CPU and RAM |
| pfSense | Load, memory, temperature and disk |
| OPNsense | CPU, cumulative WAN bytes sent/received |
| Unraid | CPU, memory, notifications, array usage |
| Syncthing Relay | Active sessions, connections, cumulative bytes relayed |
| MySpeed | Download, upload, ping |
| OpenMediaVault | Running and stopped services |

The extended capture requires three distinct, actual observations from fixture API reads at 0/30/60 seconds for every enabled chart; duplicate values are intentionally not recorded by the application. This is a visual/contract test, not historical production telemetry, and it makes no claim that a custom Homepage configuration cannot provide similar information. The capture fails for any unexpected API route, browser error, missing localized heading or absent chart samples. The manifest records the native widget's rendered label text and chart-point count. No user-host data is included.

**Polski**

Szesnaście dodatkowych typów widgetów, renderowanych przez rzeczywiste komponenty React SPDpage oraz standardowe komponenty przypiętej wersji Homepage v2.11.0. Dla każdego widgetu: EN/PL × jasny/ciemny w trzech wariantach (SPDpage standardowy i rozszerzony, Homepage standardowy). Odczyty pochodzą z kontrolowanych odpowiedzi testowych zgodnych z kontraktem proxy, nie z prywatnej infrastruktury. Widok rozszerzony sprawdza trzy różne odczyty API w odstępach 30 sekund dla każdego wykresu; aplikacja nie zapisuje powtórzonych wartości. Manifest zawiera rzeczywiste etykiety, liczbę punktów i zapytania. Nie jest to historia pomiarów produkcyjnych ani twierdzenie o możliwościach wszystkich konfiguracji Homepage. Witryna pozostaje bez zmian.

| Widget | Obserwacje rozszerzone |
|---|---|
| Synology DiskStation | Wolne miejsce, CPU, RAM |
| QNAP | CPU, RAM, temperatura, zajętość puli |
| Gatus | Cele dostępne/niedostępne, dostępność |
| Healthchecks | Kontrole dostępne/niedostępne |
| Arcane | Kontenery uruchomione/zatrzymane, aktualizacje obrazów |
| File Browser | Wolne i zajęte miejsce |
| TP-Link Omada | Aktywne urządzenia, alerty |
| evcc | Moc PV, sieci, domu i ładowarki |
| Prometheus | Cele dostępne/niedostępne/łącznie |
| Proxmox VE | CPU i RAM |
| pfSense | Obciążenie, pamięć, temperatura i dysk |
| OPNsense | CPU, sumaryczne bajty wysłane/odebrane w WAN |
| Unraid | CPU, pamięć, powiadomienia, zajętość macierzy |
| Syncthing Relay | Sesje, połączenia, sumaryczne przesłane bajty |
| MySpeed | Pobieranie, wysyłanie, ping |
| OpenMediaVault | Usługi uruchomione i zatrzymane |

## Reproduce / Odtworzenie

Use the same pinned source and Chromium. Run against SPDpage:
```sh
for f in infrastructure infrastructure2; do
  python3 scripts/widget-gallery-metrics/capture.py --fixtures scripts/widget-gallery-metrics/$f-fixtures.json --out "/tmp/$f-expanded"
  python3 scripts/widget-gallery-metrics/capture.py --compact --fixtures scripts/widget-gallery-metrics/$f-fixtures.json --out "/tmp/$f-standard"
done
```
For the Homepage comparison, copy only the capture harness files into the pinned, unmodified Homepage checkout scratch directory, then run with `--upstream --icon-root /path/to/spdpage/public/spdpage/icons`. No application source changes in the reference checkout. All data are fictional.

**Source note / Źródło:** SPDpage base ac392ca0bfd7536bc83bd06b35ff1d713295d1f7 plus this commit's native harness/fixture updates and the six-locale OPNsense counter-label clarification. The first batch does not use OPNsense labels; the second SPDpage batch was rerendered after that change. The Homepage reference is unmodified. / Własne rendery drugiej partii odświeżono po doprecyzowaniu sumarycznych liczników WAN OPNsense we wszystkich sześciu językach GUI; referencja Homepage pozostaje niezmieniona.
