# Network administration widgets

[Polski](network-admin.pl.md)

Extended, read-only views (compact views unchanged) use the configured credentials and addresses.

- **Authentik**: application, group and outpost totals; bounded outpost list with type and provider count, not health or raw configuration. Uses GET /api/v3/core/applications/, core/groups/ and outposts/instances/. [API](https://docs.goauthentik.io/developer-docs/api/)
- **NetAlertX**: six device totals including favorites and archived devices. Existing API version setting selects legacy PHP or REST GET /devices/totals. REST version also provides bounded down/new lists, anonymous by default. No MAC or IP addresses. [API](https://docs.netalertx.com/API_DEVICES/)
- **Pangolin**: bounded page of sites (reported connection status, type and combined traffic) and resources (enabled status, mode, explicit health only if present, target count). Existing organization setting and integration API key required. No addresses, domains, target details or credentials. [API](https://docs.pangolin.net/manage/integration-api)
- **WireGuard Easy**: peer count, enabled count, recent handshake count using configured threshold (not an online guarantee), received and sent counters only when complete; bounded peer list with reported handshake and combined bytes. Existing v14/v15 credentials and API version. [v14](https://github.com/wg-easy/wg-easy/blob/v14/src/lib/WireGuard.js), [v15](https://github.com/wg-easy/wg-easy/tree/v15.1.0/src/server/api/client)
- **UniFi**: modern local Network Integration API with existing API key; explicitly selected/default or sole site only, adopted device and connected client totals and bounded adopted device list. Controller without this API or only legacy login displays unavailable. [API](https://developer.ui.com/network/v10.6.109/getsiteoverviewpage)

Switch sections individually, and set maximum rows 1–20. Identity labels are off by default and require explicit opt-in; IDs, credentials and addresses are never returned by these readers. Missing data stays missing. No control actions. SWAG Dashboard remains compact: no additional safe response contract verified. OpenWrt remains unchanged in this batch.
