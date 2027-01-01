**English** | [Polski](storage-details.pl.md) · [All added widgets](README.md)

# Storage appliances — extended view

Choose **Extended** in the widget mode selector, save, then use the additional settings to toggle each chart independently. Standard mode keeps the existing compact widget and preview. Extended mode shows the selected data on the dashboard without the compact preview window.

| Widget | Extended readings | Scope |
|---|---|---|
| Synology DiskStation | Actual CPU and memory utilization, configured volume free space, uptime | Existing DSM read-only system/storage/utilization responses |
| QNAP | CPU and RAM utilization, system temperature, all-volume or configured-volume usage | Existing QTS status responses |
| OpenMediaVault | Service status counts, SMART outcome counts, or active and total download counts, depending on the selected RPC method | Existing RPC response only: no additional command or administrative RPC |
| UniFi Drive | Used, free and total capacity from the reported storage pools | Existing storage endpoint |
| TrueNAS | Load, uptime, active alerts, plus selectable disk names, models, types and capacities | Official [disk.query](https://api.truenas.com/v25.10.0/api_methods_disk.query.html) for widget version 2 (JSON-RPC); charts from existing readings in both versions |

These charts record only the actual numeric readings observed while the dashboard is open. They do not reconstruct earlier history or imply zeros where values are missing. No extra storage endpoint is added to the proprietary integrations. QNAP volume and pool usage are alternatives; select the chart corresponding to the configured mode.

TrueNAS uses the existing configured credentials and permissions. Its version 2 read-only disk query returns sanitized hardware metadata: no serial numbers, identifiers, paths, encryption passwords, raw response, or device operation controls. The disk list supports the existing multiple selection, row limit and field switches. TrueNAS widget version 1 continues to support its existing compact metrics and charts but does not request the new disk query. Existing pool display settings remain unchanged.

Read-only OpenMediaVault status and SMART use the existing configured method; see the upstream [services and SMART documentation](https://github.com/openmediavault/openmediavault-docs/blob/master/features.rst). Counts are available only when the RPC reports the necessary status fields.

Optional example for TrueNAS:

```yaml
extended: true
metricHistory: truenas.load,truenas.alerts
serverDetails: model,type,capacity
serverSelection: sda,sdb
serverLimit: 10
```
