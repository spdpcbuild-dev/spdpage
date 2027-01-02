**English** | [Polski](netdata.pl.md) · [All widgets](README.md)

# Netdata
Choose widget type `netdata` and give the base URL of a local Agent or Parent (usually port 19999). The compact tile initially shows warning and critical alarm counts, local CPU utilisation, local RAM usage and two independent RX/TX current bandwidth squares. The exact previous four-field default gains RX/TX; all custom selections are retained. Individual fields can be disabled. The unit choice applies to both directions. The CPU/RAM figures refer to the local Agent, not a sum of monitored hosts. Missing metrics are not reported as zero.

Save the service, then reopen its editor to automatically discover the configured local Agent's metrics. No host picker, additional Agent list or host tabs are needed. The initial catalogue shows useful CPU, RAM, disk, network and temperature charts, plus every previously chosen metric. Enable Show full catalog to access all original chart IDs, contexts, families and dimensions. Each chart has independent current-reading and historical-chart switches. Absent metrics remain unavailable rather than being replaced with zero.

The global chart mode and refresh setting in Hosts and disks controls chart ranges: live (60 observations at the configured interval) or the last 24 hours. Historical points come from Netdata's stored data, not from recording inside SPDpage; unavailable history is indicated. The historical plots are sampled into up to 60 points, and the current reading is queried separately from the recent 15 seconds. Only four selected charts are requested per visible page; dimension views are paginated. The configured Agent is queried directly; child and Cloud-only nodes are not queried.

The integration uses read-only [Agent REST APIs](https://learn.netdata.cloud/docs/developer-and-contributor-corner/rest-api/queries/): `/api/v1/info`, `/api/v1/charts`, `/api/v1/data`; if the legacy chart catalog returns 404, it uses v3 contexts/data instead. Chart identifiers are validated against the returned local catalogue. No Netdata Cloud account or control requests are required.

Example (new configurations):
```yaml
widget:
  type: netdata
  url: http://netdata.local:19999
  extended: true
  fields: [warnings, criticals, cpu, ram, rx, tx]
  netdataTrafficUnit: auto # or bit/s, kbit/s, Mbit/s, Gbit/s, B/s, kB/s, MB/s, GB/s
```
The editor saves chart IDs in `netdataReadings` and `netdataCharts`. Previous host/chart pair arrays are migrated by union so earlier metric choices are preserved. Legacy `netdataHosts` and `netdataAgents` settings are ignored, not automatically deleted.

The catalog is organised by CPU, RAM/swap, storage, network, hardware, containers, applications, Netdata and other system metrics. Filter by category or search by friendly name, original title, ID, family and dimensions. Common metrics are translated; unknown collector metrics retain Netdata's descriptive title. Technical IDs remain searchable and in title tooltips; selections are not changed.

**Network traffic (RX/TX):** Select the actual aggregate physical-interface bandwidth (`system.net`) or individual interface charts (`net.net`) in the Network category. The basic RX/TX squares show the local aggregate recent rate, not negotiated link speed (`net.speed`). Choose auto (scaled bits/s), explicit bit-rate or byte-rate units in the basic options; the same selection controls extended chart axes and current readings. Missing or unknown units are not guessed. Sent values reported as negative are shown as positive magnitudes. No metrics or history are invented if a collector does not provide them.

The local Agent API only exposes its own metrics and, for a Parent, streamed children. Netdata Cloud's Space inventory is a different API. SPDpage deliberately uses only the configured local Agent; it does not connect to Cloud or automatically scan other machines.
