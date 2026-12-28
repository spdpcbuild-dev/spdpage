_English first. Polska wersja poniżej._

Development pre-release for testing, not the public beta or stable channel. The `latest` image remains unchanged.

```bash
docker pull ghcr.io/spdpcbuild-dev/spdpage:1.0.7-dev
```

Immutable tested multi-architecture manifest: `sha256:5d37f22faa3e6aecb3b6ec2694d9e5ab3b06c9fe82e4978b4f9305e1e7892d0f` (AMD64 / ARM64). [GitHub Container Registry](https://github.com/spdpcbuild-dev/spdpage/pkgs/container/spdpage) · [CI, exact source and tests](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52387006045) · [Manual](https://spdpcbuild-dev.github.io/spdpage/manual/) · [Acceptance checklist](https://github.com/spdpcbuild-dev/spdpage/blob/dev/lista_odbiorowa.md).

## Highlights
- Autonomous bookmark discovery from existing reverse-proxy entries, group assignment, and separate widget suggestions.
- Independent bookmark editing, mobile and desktop, with IP/port metadata and no global edit-mode activation.
- Settings organized into four groups; read-only Notifications and separate Notification settings.
- Durable service-section visibility switch. Hide without losing configuration or ordering.
- Diagnostics and widget status improvements, six-language UI/widget localization, family pages with independent themes, responsive dialogs and protected first-time setup.
- All 2444 tests, 11 release-policy checks, real browser/performance checks, both container starts and dev-manifest publication passed.

## Polska wersja
Wydanie deweloperskie do odbioru; nie jest jeszcze publiczną betą ani kanałem stabilnym. Tag `latest` pozostaje bez zmian.

```bash
docker pull ghcr.io/spdpcbuild-dev/spdpage:1.0.7-dev
```

- Autodetekcja nowych zakładek z istniejących wpisów reverse proxy, przypisywanie grup i osobne propozycje widżetów.
- Niezależna edycja zakładek na desktopie i telefonie, komentarze IP:port oraz brak aktywacji edycji całej strony.
- Uporządkowane menu ustawień i informacyjne Powiadomienia z oddzielną konfiguracją powiadomień.
- Trwały suwak ukrywania sekcji bez kasowania konfiguracji i zmiany kolejności.
- Diagnostyka, lepsza obsługa statusu widgetów, sześć języków, niezależne motywy domowników, responsywne okna i bezpieczna inicjalizacja.
- Testy 2444/2444, 11/11 polityki wydań, Chromium, pomiary, AMD64/ARM64 i publikacja obrazu zakończone sukcesem. Odbiór właściciela nadal trwa. Plan publicznej bety: 31.12.2026 po akceptacji.

Kod źródłowy: `0192dfe062d9a6293fc1004f2ee4d75558104ecd`. Obraz: `ghcr.io/spdpcbuild-dev/spdpage@sha256:5d37f22faa3e6aecb3b6ec2694d9e5ab3b06c9fe82e4978b4f9305e1e7892d0f`.
