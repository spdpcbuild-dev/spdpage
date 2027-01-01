**English** | [Polski](netdata-agents.pl.md) · [Netdata](netdata.md)

# Additional Netdata agents

For independent Windows/Linux Agents that do not stream to the configured Parent, enable the extended widget and add up to eight named addresses in **Additional Netdata agents**, one per line:

```text
PC = http://192.168.1.25:19999
LAPTOP = http://192.168.1.26:19999
```

These are examples, not addresses discovered by SPDpage. Use each actual private LAN/VPN IPv4 address and explicit port. Save, refresh hosts, then select hosts and metrics in the same widget. Alternatively set the saved widget YAML field:

```yaml
netdataAgents: |
  PC = http://192.168.1.25:19999
  LAPTOP = http://192.168.1.26:19999
```

Additional agents use their own direct read-only API connection, without the primary Agent's password/token. Authentication-protected endpoints are not supported by this field; do not put credentials in the URL or disable existing security. Restrict additional endpoint access to the SPDpage server over LAN/VPN. The endpoint must be reachable from SPDpage itself. Address validation rejects public IPs, DNS names, loopback/link-local/metadata addresses, URL credentials, paths, queries, duplicates, and browser-provided endpoints are never accepted. Offline configured hosts remain visible, but their current readings and historical catalogs need a responding Agent; no zero data is invented. Names remain selectable, using stable endpoint-specific IDs.

Cloud's **Offline** means no Parent with accessible data; **Stale** means a disconnected child with retained history on a Parent. See [Netdata node status documentation](https://learn.netdata.cloud/docs/dashboards-and-charts/node-filter). Cloud-only nodes with no reachable local Agent cannot be queried through this integration until they become reachable or stream to a Parent.
