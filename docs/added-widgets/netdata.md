**English** | [Polski](netdata.pl.md) · [All widgets](README.md)

# Netdata
Choose widget type `netdata` and give the base URL of a local Agent or Parent (usually port 19999). The compact tile initially shows warning and critical alarm counts, local CPU utilisation, local RAM usage and two independent RX/TX current bandwidth squares. The exact previous four-field default gains RX/TX; all custom selections are retained. Individual fields can be disabled. The unit choice applies to both directions. The CPU/RAM figures refer to the local Agent, not a sum of monitored hosts. Missing metrics are not reported as zero.

Enable the expanded view, save the service, then reopen its editor to discover monitored hosts. Select one or multiple hosts (including the Parent itself), choose a host in the metric catalog. The initial view shows a curated selection of useful system/CPU, RAM, disk, network and temperature charts, plus every previously chosen metric. Enable Show full catalog to access all original chart IDs, contexts, families and dimensions. Each chart has independent current-reading and historical-chart switches. All selected hosts inherit a single common metric template. Click a host tab in the expanded view to see only that host's readings; an unavailable chart or offline host is not substituted with zero. Exact chart IDs are shared; a specific disk/interface identifier absent on the selected host is shown unavailable rather than guessing another device.

The global chart mode and refresh setting in Hosts and disks controls chart ranges: live (60 observations at the configured interval) or the last 24 hours. Historical points come from Netdata's stored data, not from recording inside SPDpage; unavailable history is indicated. The historical plots are sampled into up to 60 points, and the current reading is queried separately from the recent 15 seconds. Only four selected charts are requested per visible page; dimension views are paginated. Host status uses the Agent's reported reachability, and legacy hosts without an explicit status show Unknown. Local Agent is queried directly; child requests remain on the configured Parent.

The integration uses read-only [Agent REST APIs](https://learn.netdata.cloud/docs/developer-and-contributor-corner/rest-api/queries/): `/api/v1/info`, `/api/v1/charts`, `/api/v1/data`; if the legacy chart catalog returns 404, it uses v3 contexts/data instead. Hosts and chart identifiers are validated against the returned inventory. No Netdata Cloud account or control requests are required.

Example (new configurations):
```yaml
widget:
  type: netdata
  url: http://netdata.local:19999
  extended: true
  fields: [warnings, criticals, cpu, ram, rx, tx]
  netdataTrafficUnit: auto # or bit/s, kbit/s, Mbit/s, Gbit/s, B/s, kB/s, MB/s, GB/s
```
The editor saves the selected host IDs and shared chart IDs as JSON string settings (`netdataHosts`, `netdataReadings`, `netdataCharts`). Previous host/chart pair arrays are migrated by union so earlier metric choices are preserved. Do not copy host identifiers from another installation.

The catalog is organised by CPU, RAM/swap, storage, network, hardware, containers, applications, Netdata and other system metrics. Filter by category or search by friendly name, original title, ID, family and dimensions. Common metrics are translated; unknown collector metrics retain Netdata's descriptive title. Technical IDs remain searchable and in title tooltips; selections are not changed.

**Network traffic (RX/TX):** Select the actual aggregate physical-interface bandwidth (`system.net`) or individual interface charts (`net.net`) in the Network category. The basic RX/TX squares show the local aggregate recent rate, not negotiated link speed (`net.speed`). Choose auto (scaled bits/s), explicit bit-rate or byte-rate units in the basic options; the same selection controls extended chart axes and current readings. Missing or unknown units are not guessed. Sent values reported as negative are shown as positive magnitudes. No metrics or history are invented if a collector does not provide them.

Host discovery checks modern v3/v2 node inventories and merges them with the legacy v1 inventory. Select multiple streamed hosts, including Windows and Linux when reported, with stable node identities. Independent Cloud-only agents are not enumerated by a local Agent REST API: configure streaming to a Parent or explicitly add each reachable Agent's LAN/VPN address in this widget. Saved additional agents remain on the host list when offline.

[Additional independent LAN/VPN agents](netdata-agents.md) — configuration / konfiguracja.
