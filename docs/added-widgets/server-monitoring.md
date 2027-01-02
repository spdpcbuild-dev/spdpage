**English** | [Polski](server-monitoring.pl.md)

# Extended monitoring widgets

These read-only views retain the original compact widget and offer individual metric switches. The optional names/IDs list accepts comma-separated exact matches; the row limit is 1–100 (default 20). Empty selection means all entries. No changes are made to monitored infrastructure.

| Widget              | Extended readings                                                                                                                                          | Upstream read-only data                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Checkmk             | Host/service lists, state, check output, last check; select each list independently                                                                        | `GET domain-types/host/collections/all` and `GET domain-types/service/collections/all`, monitoring columns |
| Beszel              | Systems, status, CPU, memory, disk, network, temperature, load, GPU, uptime, services, updates, battery, agent version, last update                        | `GET /api/collections/systems/records`, existing permissions/system ID                                     |
| Scrutiny            | Active drives, SMART/Scrutiny state, host, model, capacity, firmware, protocol, temperature, power-on hours, collection date, returned temperature history | `GET /api/summary`                                                                                         |
| [NetMap](netmap.md) | Devices, health, uptime, latency and recent returned measurements                                                                                          | `GET /api/v1/monitoring/devices`                                                                           |

Optional readings are shown only when supplied by the underlying API. The Scrutiny state reports the raw device status (SMART and/or Scrutiny failure), while compact counts retain the configured threshold. No additional polling of drive history or state-changing requests is performed. The Beszel systems endpoint returns the most recent system snapshot, not historical time series.

For a saved widget, the editor offers API-backed multi-selection as well as manual IDs and names. Sources: [Checkmk REST API](https://docs.checkmk.com/rest-api/latest/v1.html), [Beszel](https://github.com/henrygd/beszel), [Scrutiny](https://github.com/AnalogJ/scrutiny), [NetMap](https://github.com/xoriin/NetMap).
