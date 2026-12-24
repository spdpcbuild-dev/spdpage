---
title: NetMap
description: NetMap Widget Configuration
---

_Added in SPDpage; not part of Homepage._

Learn more about [NetMap](https://github.com/xoriin/NetMap).

Create an API key in NetMap under Profile > API keys. It carries the rights of its owner, so a user with the Viewer role is enough.

Allowed fields: `["total", "online", "offline", "unhealthy", "paused", "latency"]`. The first three and `latency` are shown by default. `latency` is the average of the last hour.

```yaml
widget:
  type: netmap
  url: http://netmap.host.or.ip:8080
  key: nm_yourapikey
```
