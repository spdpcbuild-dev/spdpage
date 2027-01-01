import { useTranslation } from "next-i18next/pages";

import useText from "../text";

import { networkCount, networkEnabled, networkSections } from "./network-settings";
import { Rows } from "./rows";
import { Problem, useExtended } from "./use-extended";

export function NetworkExtraResults({ widget, data, text, t }) {
  const format = (value) =>
    value === null || value === undefined ? "—" : t("common.number", { value, maximumFractionDigits: 2 });
  const date = (value) => new Date(value).toLocaleString(text.language, { dateStyle: "short", timeStyle: "short" });
  const labels = {
    networkProxyHosts: "networkHost",
    networkProxyServices: "networkService",
    networkCertificates: "networkCertificate",
    networkDeviceList: "networkDevice",
    networkTunnelConnections: "networkConnection",
    networkOutposts: "networkOutpost",
    networkPangolinSites: "networkSite",
    networkPangolinResources: "networkResource",
  };
  return (
    <>
      {networkSections[widget.type]
        ?.filter((name) => name !== "networkNames" && networkEnabled(widget, name))
        .map((name) => {
          const rows = data.sections?.[name];
          if (rows === undefined) return null;
          if (rows === null)
            return (
              <div key={name}>
                <h4>{text(name)}</h4>
                <Problem reason="down" />
              </div>
            );
          const limited = [
            "networkIdentityCounts",
            "networkDiscoveryCounts",
            "networkWgSummary",
            "networkUnifiCounts",
            "networkDnsSummary",
            "networkProxyOverview",
            "networkDeviceSummary",
            "networkTailDevice",
            "networkTailRoutes",
            "networkVpnStatus",
            "networkVpnLocation",
            "networkVpnPorts",
            "networkTunnelSummary",
            "networkAlertSummary",
            "networkNextdnsStatus",
            "networkNextdnsProtocols",
            "networkNextdnsEncryption",
            "networkNextdnsDnssec",
          ].includes(name)
            ? rows
            : rows.slice(0, networkCount(widget));
          return (
            <Rows
              key={name}
              title={text(name)}
              empty={text("networkNoData")}
              rows={limited.map((row, i) => {
                const nameAllowed = name === "networkDnsTypes" || networkEnabled(widget, "networkNames");
                const label = row.key
                  ? [row.prefix, text(row.key)].filter(Boolean).join(" · ")
                  : name === "networkDnsHistory" && row.date
                    ? date(row.date)
                    : row.publicName ||
                      (nameAllowed && row.name) ||
                      `${text(labels[name] ?? "networkDevice")} ${i + 1}`;
                const details = [];
                if (row.textValue) details.push(row.textValue);
                if (row.valueKey) details.push(text(row.valueKey));
                if (row.booleanValue === true || row.booleanValue === false)
                  details.push(text(row.booleanValue ? "networkYes" : "networkNo"));
                if (row.dateValue) details.push(date(row.dateValue));
                if (row.status) details.push(text(`networkStatus_${row.status}`));
                if (row.online === true || row.online === false)
                  details.push(text(row.online ? "networkOnline" : "networkOffline"));
                if (row.expired === true) details.push(text("networkExpired"));
                if (row.tls === true || row.tls === false) details.push(row.tls ? "TLS" : text("networkNoTls"));
                if (row.expires) details.push(`${text("networkExpires")}: ${date(row.expires)}`);
                if (name === "networkDnsHistory") details.push(`${format(row.value)} / ${format(row.other)}`);
                else if (row.value !== undefined && row.value !== null)
                  details.push(
                    `${name === "networkDeviceList" ? text("networkApprovedRoutes") + ": " : ""}${row.detailKey ? text(row.detailKey) + ": " : ""}${row.unit === "bytes" ? t("common.bytes", { value: row.value }) : format(row.value) + (row.unit ?? "")}${row.suffix ?? ""}`,
                  );
                return {
                  id: row.id,
                  name: label,
                  detail: details.join(" · ") || "—",
                  note: [
                    row.note,
                    name === "networkDeviceList" && row.date && `${text("networkLastSeen")}: ${date(row.date)}`,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  dot:
                    row.status === "disabled" || row.online === false || row.expired === true
                      ? "bad"
                      : row.status === "warning"
                        ? "warn"
                        : row.status === "enabled" || row.online === true
                          ? "good"
                          : undefined,
                };
              })}
            />
          );
        })}
    </>
  );
}

export default function NetworkExtra({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const data = useExtended(widget, 60_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  return <NetworkExtraResults widget={widget} data={data} text={text} t={t} />;
}
