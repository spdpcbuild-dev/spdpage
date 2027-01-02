export const networkExtraTypes = [
  "pihole",
  "technitium",
  "traefik",
  "npm",
  "netbird",
  "headscale",
  "tailscale",
  "gluetun",
  "cloudflared",
  "crowdsec",
  "nextdns",
  "authentik",
  "netalertx",
  "pangolin",
  "wgeasy",
  "unifi",
];
export const networkSections = {
  authentik: ["networkIdentityCounts", "networkOutposts", "networkNames"],
  netalertx: ["networkDiscoveryCounts", "networkDiscoveryDown", "networkDiscoveryNew", "networkNames"],
  pangolin: ["networkPangolinSites", "networkPangolinResources", "networkNames"],
  wgeasy: ["networkWgSummary", "networkWgPeers", "networkNames"],
  unifi: ["networkUnifiCounts", "networkUnifiDevices", "networkNames"],
  tailscale: ["networkTailDevice", "networkTailRoutes"],
  gluetun: ["networkVpnStatus", "networkVpnLocation", "networkVpnPorts"],
  cloudflared: ["networkTunnelSummary", "networkTunnelConnections"],
  crowdsec: ["networkAlertSummary", "networkAlertScenarios"],
  nextdns: [
    "networkNextdnsStatus",
    "networkNextdnsProtocols",
    "networkNextdnsTypes",
    "networkNextdnsEncryption",
    "networkNextdnsDnssec",
  ],
  pihole: ["networkDnsSummary", "networkDnsTypes", "networkDnsHistory"],
  technitium: ["networkDnsSummary", "networkDnsHistory"],
  traefik: ["networkProxyOverview", "networkProxyHosts", "networkProxyServices", "networkNames"],
  npm: ["networkProxyHosts", "networkCertificates", "networkNames"],
  netbird: ["networkDeviceSummary", "networkDeviceList", "networkNames"],
  headscale: ["networkDeviceSummary", "networkDeviceList", "networkNames"],
  gitea: ["networkRepos", "networkActivity", "networkPrivateRepos"],
  caddy: ["networkUpstreams", "networkUpstreamAddresses"],
  adguard: ["networkFiltering", "networkClients", "networkQueries"],
  mikrotik: ["networkResources", "networkInterfaces"],
  homeassistant: ["networkEntities"],
};
export const networkOptions = (type) => [
  ...(networkSections[type] ?? []),
  ...(type === "homeassistant" ? ["networkEntityIds"] : []),
  ...(networkSections[type] ? ["networkRowCount"] : []),
];
export const networkEnabled = (widget, name) =>
  widget[name] === undefined || widget[name] === ""
    ? !["networkPrivateRepos", "networkUpstreamAddresses", "networkNames"].includes(name)
    : String(widget[name]) === "true";
export const networkCount = (widget) => Math.min(20, Math.max(1, Math.floor(Number(widget.networkRowCount) || 5)));
export const entityIds = (widget) =>
  [
    ...new Set(
      String(widget.networkEntityIds ?? "")
        .split(/[,\n]/)
        .map((id) => id.trim())
        .filter((id) =>
          /^(sensor|binary_sensor|light|switch|fan|climate|cover|humidifier|lock|water_heater|vacuum|input_boolean)\.[a-z0-9_]+$/.test(
            id,
          ),
        ),
    ),
  ].slice(0, networkCount(widget));
