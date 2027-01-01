[English](netdata-agents.md) | **Polski** · [Netdata](netdata.pl.md)

# Dodatkowe agenty Netdata

Dla niezależnych agentów Windows/Linux, które nie przesyłają danych do wskazanego Parent, włącz rozszerzony widget i dodaj maksymalnie osiem nazwanych adresów w polu **Dodatkowe agenty Netdata**, jeden na wiersz:

```text
PC = http://192.168.1.25:19999
LAPTOP = http://192.168.1.26:19999
```

To tylko przykłady, nie są to wykryte adresy. Użyj rzeczywistych prywatnych adresów IPv4 LAN/VPN oraz portów. Zapisz, odśwież hosty i wybierz je oraz metryki w jednym widgecie. Pole YAML:

```yaml
netdataAgents: |
  PC = http://192.168.1.25:19999
  LAPTOP = http://192.168.1.26:19999
```

Dodatkowe agenty używają własnego bezpośredniego połączenia API tylko do odczytu, bez hasła lub tokena głównego Agenta. To pole nie obsługuje dodatkowych danych logowania; nie wpisuj ich w URL i nie wyłączaj zabezpieczeń. Ogranicz dostęp do endpointu do serwera SPDpage przez LAN/VPN. Endpoint musi być dostępny z samego SPDpage. Walidacja odrzuca adresy publiczne, nazwy DNS, loopback/link-local/metadata, logowanie w URL, ścieżki, parametry i duplikaty. Browser nie może wskazać docelowego adresu w żądaniu odczytu. Skonfigurowane hosty offline pozostają na liście; aktualne odczyty i katalog historii wymagają odpowiadającego agenta, bez podstawiania zer. Identyfikatory są stabilne dla danego adresu.

Cloud oznacza **Offline**, gdy żaden Parent nie udostępnia danych, oraz **Stale**, gdy odłączony Child ma historię zachowaną na Parent. Zobacz [stany hostów Netdata](https://learn.netdata.cloud/docs/dashboards-and-charts/node-filter). Hosty widoczne wyłącznie w Cloud, bez dostępnego lokalnego Agenta, nie zwrócą danych do widgetu do czasu połączenia lub streamingu do Parent.
