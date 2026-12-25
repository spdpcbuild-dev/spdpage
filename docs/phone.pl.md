[English](phone.md) | **Polski**

# SPDpage na telefonie

SPDpage może stać na ekranie telefonu jak aplikacja: z własną ikoną, bez paska przeglądarki i w kolorach Twojego motywu. Strona dla domowników, np. `/dom`, instaluje się jako osobna aplikacja, pod własną nazwą.

## Otwórz

W SPDpage otwórz koło zębate > **Na telefonie** i skieruj aparat telefonu na kod. Telefon musi być w tej samej sieci albo połączony z nią przez VPN. Jeśli masz SPDpage otwarte jako `localhost`, wpisz adres, którego używają inne urządzenia.

## Zainstaluj

| Telefon               | Kroki                                                                    |
| --------------------- | ------------------------------------------------------------------------ |
| Android, Chrome       | Trzy kropki > **Dodaj do ekranu głównego** albo **Zainstaluj aplikację** |
| Android, Firefox      | Trzy kropki > **Dodaj do ekranu głównego**                               |
| iPhone i iPad, Safari | Przycisk udostępniania > **Do ekranu początkowego**                      |

Na komputerze Chrome i Edge pokazują przycisk instalacji w pasku adresu.

## Po co HTTPS

Android instaluje pełną aplikację tylko z adresu `https://` z certyfikatem, któremu telefon ufa. Z `http://192.168.1.10:2233` zrobi skrót, który otwiera się w przeglądarce. Cała reszta SPDpage działa bez HTTPS.

Dwa sposoby na taki adres w domu:

**Tailscale**, najszybszy. Gdy Tailscale działa na serwerze i na telefonie, a w jego panelu są włączone certyfikaty HTTPS, uruchom na serwerze:

```bash
sudo tailscale serve --bg 2233
```

Polecenie pokaże adres, np. `https://server.your-net.ts.net`. Działa on tylko w Twojej sieci Tailscale.

**Własna domena i reverse proxy**, np. Nginx Proxy Manager, Caddy albo Traefik. Niech pobierze certyfikat dla nazwy takiej jak `start.example.com` metodą DNS challenge, wtedy nic nie trzeba otwierać na internet, i kieruje ruch na port 2233.

W obu przypadkach dopisz nową nazwę do dozwolonych adresów i uruchom kontener ponownie:

```yaml
environment:
  SPDPAGE_ALLOWED_HOSTS: 192.168.1.10:2233,server.your-net.ts.net
```

Nie wystawiaj SPDpage na cały internet. Kto zna adres, widzi stronę; hasło edycji chroni tylko przed zmianami.
