# DNS, reverse proxies and mesh VPN — extended views

[Polska wersja](network-extra.pl.md)

The original compact widgets remain intact. Configure the service URL and credentials in the existing editor, save, then choose the additional sections and a list limit between 1 and 20. The extended mode remains on the dashboard even when widget previews are disabled.

| Integration | Additional read-only details |
| --- | --- |
| Pi-hole 5 | DNS query, filter, cache, forward and client summary from the existing legacy API. |
| Pi-hole 6 | DNS summary, query-type counts and recent aggregate DNS activity intervals. Uses the configured app password for session authentication; does not query individual domains/clients. [Upstream statistics schema](https://github.com/pi-hole/FTL/blob/master/src/api/docs/content/specs/stats.yaml), [history schema](https://github.com/pi-hole/FTL/blob/master/src/api/docs/content/specs/history.yaml). |
| Technitium DNS | Query outcome/source counters, zones, cache entries, and aggregate activity from the configured time range/node. [Dashboard stats API](https://github.com/TechnitiumSoftware/DnsServer/blob/master/APIDOCS.md#get-stats). |
| Traefik | HTTP/TCP/UDP configuration counts and bounded HTTP router/service status lists. These are configuration states, not proof of backend availability. [Dashboard API](https://doc.traefik.io/traefik/reference/install-configuration/api-dashboard/). |
| Nginx Proxy Manager | Proxy host enabled state, Nginx-reported status, TLS configuration and certificate expiry list. [Official API schema](https://github.com/NginxProxyManager/nginx-proxy-manager/blob/v2/backend/schema/swagger.json). |
| NetBird | Current peer counts, online/offline/unknown state, expired login, last seen, client OS/version. [Peer API](https://docs.netbird.io/api/resources/peers). |
| Headscale | API v1 node counts and status, last seen, key expiry and approved route counts without route addresses. [API v1 contract](https://github.com/juanfont/headscale/blob/v0.28.0/proto/headscale/v1/headscale.proto), [node schema](https://github.com/juanfont/headscale/blob/v0.28.0/proto/headscale/v1/node.proto). A server that removed this API reports unavailable; no new API is guessed. |

Host and device names are hidden by default. Enable the separate visibility option only if all dashboard viewers may see them. No raw proxy configuration, DNS lookup logs, client addresses, user identifiers, public/private keys, certificates, API credentials or route targets are returned to the browser. Authentication POSTs are used only for Pi-hole/NPM sessions; information requests are GET only. Missing fields are omitted or shown as unavailable, never guessed. The documented fixtures represent API contracts, not live service acceptance tests.
