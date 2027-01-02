---
title: Tailscale
description: Tailscale Widget Configuration
---

Learn more about [Tailscale](https://github.com/tailscale/tailscale).

You will need to generate an API access token from the [keys page](https://login.tailscale.com/admin/settings/keys) on the Tailscale dashboard.

To find your device ID, go to the [machine overview page](https://login.tailscale.com/admin/machines) and select your machine. In the "Machine Details" section, copy your `ID`. It will end with `CNTRL`.

Allowed fields: `[ "address", "last_seen", "expires", "user", "hostname", "name", "client_version", "os", "created", "authorized", "is_external", "update_available", "tags" ]`.

The User field displays only the identifier before `@` for email-style accounts (for example `demo@example.invalid` becomes `demo`). Non-email identifiers remain unchanged. The compact display is consistent on phones and desktops, with no change to the API or stored settings.

**PL:** Pole Użytkownik pokazuje tylko identyfikator przed `@` w kontach e-mail (np. `demo@example.invalid` jako `demo`). Identyfikatory bez domeny pozostają bez zmian. Wygląd na telefonach i komputerach jest spójny; API i zapisane ustawienia nie zmieniają się.

```yaml
widget:
  type: tailscale
  deviceid: deviceid
  key: tailscalekey
```
