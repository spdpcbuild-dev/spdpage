# Counter typography acceptance / Weryfikacja typografii liczników

Native React Block and Container components with genuine SPDpage grid and theme CSS, across twenty-four counter arrangements representative of service, monitoring, download, cloud, entertainment and gaming cards. EN/PL × dark/light at 275/335/350/700 px card widths. Fixtures are fictional; no user's account or live service is contacted. Checks horizontal centering and the vertical midpoint of the visible value + label text (within 2 CSS px), no horizontal overflow, no broken grouped numbers and selected longer single-word labels at normal desktop/mobile widths. Media lists and calendar are not counter grids and intentionally remain unchanged.

Natywne komponenty Block i Container, 24 reprezentatywne układy liczników, EN/PL, jasny/ciemny, szerokości 275/335/350/700 px. Dane fikcyjne. Weryfikacja wyśrodkowania w poziomie oraz środka widocznej pary wartość + etykieta w pionie (tolerancja 2 px CSS), braku przepełnienia, niełamanych liczb i wybranych dłuższych etykiet. Listy multimediów, gier i kalendarz pozostają bez zmian.

```sh
CHROMIUM=/path/to/chromium python3 scripts/widget-counter-check/validate.py --out /tmp/counter-check
```

Requires installed project dependencies, Python Playwright, Pillow and Chromium. The output contains four screenshots and a detailed results manifest; no site publishing.
