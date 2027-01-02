[English](recommended-stack.md) | [Polski](recommended-stack.pl.md)

# Recommended HomeLab applications

To make SPDpage a truly useful tool for proactively monitoring infrastructure and services in your homelab, I recommend including the following applications in your container stack. Each unlocks specific dashboard features. Choose the ones that fit your needs – none is a mandatory SPDpage dependency, and you do not need to install them all.

## Features and recommended applications

| SPDpage feature | Recommended application | Usage and setup |
| --- | --- | --- |
| Host panel, CPU/RAM/temperature charts and mounted disk usage | [Beszel](https://beszel.dev/) / [Glances](https://github.com/nicolargo/glances) | Remote data source; both are alternatives. Local readings need no companion app. [Setup](integrations.md#beszel-hosts) |
| Service availability, uptime and incidents | [Uptime Kuma](https://github.com/louislam/uptime-kuma) | Recommended for service availability: status page metrics and extended monitoring details. [Setup](added-widgets/uptimekuma.md) |
| Automatic discovery of services and shortcuts | [Caddy](https://caddyserver.com/) | Recommended for discovery through a read-only active configuration export; optional if using IP:port shortcuts. [Setup](spdpage.md#caddy-discovery) |
| Container and stack status | [Portainer](https://github.com/portainer/portainer) | Widget reads the visible environments and container/stack status; management remains in Portainer. [Setup](added-widgets/portainer.md) |
| Container health, logs and image updates | [Dozzle](https://dozzle.dev/) | Widget displays status and update indicators; logs and updating are in Dozzle itself. [Setup](added-widgets/dozzle.md) |
| SMART drive health | [Beszel](https://beszel.dev/) / [Scrutiny](https://github.com/AnalogJ/scrutiny) | One source is sufficient. Optional Scrutiny widget counts passed, failed and unknown drives. SMART requires compatible drives and collector access. [Setup](integrations.md) |
| Backup status | [HBM](https://github.com/spdpcbuild-dev/hbm) | Shows backup outcome counts and alarms; creation and restoration stay in the backup application. [Setup](added-widgets/hbm.md) |
| Failure notifications | [ntfy](https://ntfy.sh/) / Discord / Telegram | Choose one configured destination for SPDpage alerts. [Setup](integrations.md#notifications) |
| Internet speed history | [Speedtest Tracker](https://docs.speedtest-tracker.dev/) | Read-only results, speeds, ping and recent measurements. [Setup](added-widgets/speedtest.md) |
| DNS statistics | [AdGuard Home](https://github.com/AdguardTeam/AdGuardHome) / [Pi-hole](https://pi-hole.net/) | Use the widget matching your DNS resolver. [Setup](widgets/services/adguard-home.md) |
| Device availability on the network | [NetMap](https://github.com/xoriin/NetMap) | Device counts, online/offline and response times. [Setup](added-widgets/netmap.md) |
| Advanced system metrics | [Netdata](https://www.netdata.cloud/) | Optional local Agent metrics and charts, including network RX/TX. [Setup](added-widgets/netdata.md) |
| UPS monitoring and power charts | [PeaNUT](https://github.com/Brandawg93/PeaNUT) + [NUT](https://networkupstools.org/) | Optional; requires a supported UPS and NUT. Actual fields depend on hardware. [Setup](added-widgets/peanut.md) |
