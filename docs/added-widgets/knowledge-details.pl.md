[English](knowledge-details.md) | **Polski** · [Wszystkie dodane widżety](README.pl.md)

# Dom i wiedza — zbiorcze widoki rozszerzone

W standardowej liście wyboru trybu wybierz **Rozszerzony** i zapisz. W ustawieniach dodatkowych wybierz niezależne wykresy i dodatkowe kafelki zbiorcze. Dotychczasowy kafelek podstawowy oraz jego ustawienia pozostają bez zmian.

| Widżet | Odczyty wykresów | Dodatkowe dane liczbowe |
|---|---|---|
| Homebox | Przedmioty, gwarancje, lokalizacje, etykiety, użytkownicy | Bez nazw przedmiotów, notatek, cen i historii finansowej |
| Mealie | Przepisy, kategorie, tagi i użytkownicy z wybranej odpowiedzi statystyk v1/v2 | Bez nazw przepisów i planów posiłków |
| Paperless-ngx | Liczba wszystkich dokumentów i dokumentów w skrzynce | Liczniki tagów, korespondentów, typów i ścieżek dokumentów, znaków w indeksie oraz grup PDF/obraz/tekst/inne |
| PlantIt | Liczba roślin, wpisów w dzienniku, zdjęć i gatunków botanicznych | Bez treści dziennika i zdjęć |
| Changedetection.io | Obserwacje i nieprzejrzane zmiany | Liczby obserwacji aktywnych, wstrzymanych, z błędami, wyciszonych i nigdy niesprawdzonych |
| FreshRSS | Nieprzeczytane wpisy i subskrypcje | Bez nazw kanałów i artykułów ani adresów URL |
| Miniflux | Wpisy przeczytane i nieprzeczytane | Kanały z nieprzeczytanymi wpisami i kanały z licznikami (nie wszystkie subskrypcje) |

Wykresy zapisują wyłącznie rzeczywiste wartości liczbowe obserwowane podczas otwarcia panelu. Jeśli dana wersja usługi nie udostępnia pola, odczyt pozostaje niedostępny zamiast fałszywego zera. Wartości finansowe Homebox celowo wykluczono z listy wykresów rozszerzonych; ustawienie dotychczasowej wartości w widoku podstawowym nie zmienia się.

Zapytania tylko do odczytu z istniejących widżetów nie zmieniły się, a dodatkowe kafelki używają tych samych odpowiedzi API z pamięci podręcznej. Nowe kafelki nie wyświetlają treści dokumentów, nazw kanałów, adresów obserwacji, opisów błędów, identyfikatorów ani surowych typów MIME. Nie dodano akcji oznaczania jako przeczytane, pobierania treści, odświeżania, ponownego sprawdzania, tworzenia i usuwania. Sesje Homebox i FreshRSS są rozdzielone według zapisanej tożsamości widżetu i danych logowania.

Zweryfikowane źródła dodatkowych danych tylko do odczytu:
- [Paperless-ngx StatisticsView](https://github.com/paperless-ngx/paperless-ngx/blob/dev/src/documents/views.py), z ograniczeniem do dotychczasowych uprawnień użytkownika.
- [Changedetection.io Watch API](https://github.com/dgtlmoon/changedetection.io/blob/master/changedetectionio/api/Watch.py) i [OpenAPI](https://github.com/dgtlmoon/changedetection.io/blob/master/docs/api-spec.yaml); nie jest wysyłany parametr ponownego sprawdzania.
- [Miniflux feed counters](https://github.com/miniflux/v2/blob/main/internal/api/README.md#get-v1feedscounters); kanały bez odczytanych i nieodczytanych wpisów mogą nie pojawić się w mapach liczników.

Integracje z samymi wykresami używają dotychczasowych endpointów SPDpage: statystyk grup Homebox, [Mealie](https://docs.mealie.io/contributors/developers-guide/migration-guide/), statystyk PlantIt oraz [Google Reader API](https://freshrss.github.io/FreshRSS/en/developers/06_GoogleReader_API.html) FreshRSS. Nie wprowadzono nowych niepotwierdzonych endpointów.

Przykład opcjonalny:

```yaml
extended: true
metricHistory: paperlessngx.inbox,paperlessngx.total
knowledgeDetails: tag_count,document_type_count,pdf,image
```

Ustaw `knowledgeDetails: none`, aby ukryć dodatkowe kafelki, lub `metricHistory: none`, aby niezależnie wyłączyć wszystkie wykresy. Opcje dostępne są we wspólnym edytorze.
