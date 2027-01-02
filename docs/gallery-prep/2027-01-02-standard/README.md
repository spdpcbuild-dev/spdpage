# Standard widget gallery refresh / Odświeżenie galerii standardowych widgetów

**English:** 128 additional native compact captures (32 widgets with four locale/theme combinations), using prepared source `3ed1bb0e6d8fc6ee28e229f0a755b3778ba75f39`. The real React components are rendered with production styles and fictional fixture data, without extended panels. Each capture manifest confirms the expected API routes and absence of unexpected requests or browser page errors. The earlier batch-4 compact captures and corresponding Homepage references are indexed separately. No website deployment.

**Polski:** 128 dodatkowych natywnych renderów standardowych (32 widgety, kombinacje EN/PL oraz jasny/ciemny), z gałęzi przygotowawczej. Komponenty React z rzeczywistymi stylami i danymi testowymi, bez paneli rozszerzonych. Manifesty potwierdzają oczekiwane trasy API i brak nieoczekiwanych żądań lub błędów przeglądarki. Wcześniejsza partia 4 oraz odpowiedniki Homepage są katalogowane osobno. Bez wdrożenia witryny.

```sh
for b in 1 2 3 5; do
  python3 scripts/widget-gallery.py --components --batch "$b" --compact . --out "/tmp/standard-batch$b"
done
```
