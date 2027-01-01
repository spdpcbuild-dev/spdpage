# Network security integrations — extended views

[Polska wersja](network-security.pl.md)

The existing compact widgets, addresses and authentication options are unchanged. Enable extended mode and select sections in the shared editor. The list limit (1–20) only restricts lists; aggregate counters retain their indicated scope. These views do not provide controls, configuration edits, raw logs, or new credential fields.

| Integration | Extended data and verified read-only API |
| --- | --- |
| Tailscale | Configured device's authorization, control connection, update/expiry flags, OS/client version and reported dates; advertised/enabled subnet route counts. [Official API client source](https://github.com/tailscale/tailscale-client-go-v2/blob/main/devices.go). Device IDs, user identities, IPs, tags and key material are excluded from the extended response. |
| Gluetun | VPN/DNS service states, VPN exit country/region, number of forwarded ports (not their values). [Official control server](https://github.com/qdm12/gluetun-wiki/blob/main/setup/advanced/control-server.md). Current GET VPN endpoint falls back to documented legacy GET only on missing endpoint; no settings or control routes. |
| Cloudflared | Configured tunnel state; returned connectors and connections, active/reconnect counts where the API supplies all statuses; bounded connection location (Cloudflare colo), version, architecture and creation time. [Cloudflare Tunnel connections API](https://developers.cloudflare.com/api/tunnels/connections/methods/list/). Counters describe the returned list, not an assumed total across pages. Origin addresses, account/tunnel/connector IDs and configuration are never included. |
| CrowdSec | Local alerts returned in the last 24 h, bounded to 500; simulated/event counts where present and public CrowdSec scenario aggregation. Custom scenario names fall into an anonymous bucket. [Local API authentication](https://docs.crowdsec.net/docs/local_api/authentication/), [upstream alert model](https://github.com/crowdsecurity/crowdsec/blob/master/pkg/models/alert.go). No alert source/address/identity, raw messages, events, or log text are exposed. A count of 500 displays as 500+. |
| NextDNS | Configured profile's 24 h status, DNS transport and record-type breakdown, encryption and DNSSEC counts. [Official analytics documentation](https://docs.nextdns.io/api-reference/analytics/status). DNSSEC counts only the documented default/allowed responses; no domains, devices, IPs or logs. |

The vendor API hosts for Tailscale, Cloudflare and NextDNS are fixed to their documented HTTPS endpoints. Session authentication for CrowdSec reuses the bounded server-side login cache; API queries are read-only GET. Missing fields are omitted or indicated as unavailable. Test fixtures cover response contracts, not actual live server acceptance.
