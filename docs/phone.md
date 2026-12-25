**English** | [Polski](phone.pl.md)

# SPDpage on a phone

SPDpage can stand on the phone's screen like an application: with its own icon, without the bar of the browser, and with the colours of your theme. A page for the family, such as `/dom`, is installed as an application of its own, with its own name.

## Open it

In SPDpage open the gear > **On the phone** and point the phone's camera at the code. The phone has to be in the same network, or connected to it by VPN. When you opened SPDpage as `localhost`, type the address that other devices use.

## Install it

| Phone                   | Steps                                                  |
| ----------------------- | ------------------------------------------------------ |
| Android, Chrome         | Three dots > **Add to Home screen** or **Install app** |
| Android, Firefox        | Three dots > **Add to Home screen**                    |
| iPhone and iPad, Safari | Share button > **Add to Home Screen**                  |

On a computer, Chrome and Edge show an install button in the address bar.

## Why HTTPS

Android installs a full application only from an `https://` address with a certificate that the phone trusts. From `http://192.168.1.10:2233` it makes a shortcut, which opens in the browser. Everything else in SPDpage works without HTTPS.

Two ways to get such an address at home:

**Tailscale**, the quickest one. With Tailscale on the server and on the phone, and HTTPS certificates switched on in its admin console, run on the server:

```bash
sudo tailscale serve --bg 2233
```

The command prints the address, such as `https://server.your-net.ts.net`. It works only in your own Tailscale network.

**Your own domain and a reverse proxy**, such as Nginx Proxy Manager, Caddy or Traefik. Let it get a certificate for a name like `start.example.com` with the DNS challenge, so that nothing has to be opened to the internet, and send the traffic to port 2233.

In both cases add the new name to the allowed addresses and start the container again:

```yaml
environment:
  SPDPAGE_ALLOWED_HOSTS: 192.168.1.10:2233,server.your-net.ts.net
```

Do not open SPDpage to the whole internet. Everyone who reaches the address sees the page; the edit password protects only changes.
