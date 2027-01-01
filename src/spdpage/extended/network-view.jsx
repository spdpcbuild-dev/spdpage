import { useTranslation } from "next-i18next/pages";

import useText from "../text";

import { networkEnabled } from "./network-settings";
import { Rows } from "./rows";
import { Problem, useExtended } from "./use-extended";

export default function NetworkDetails({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const data = useExtended(widget, 60_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  const amount = (value, unit) =>
    value == null ? "—" : unit === "bytes" ? t("common.bytes", { value }) : `${value}${unit ?? ""}`;
  const relative = (value) => value && t("common.relativeDate", { value });
  const metric = (item) => ({ id: item.id, name: text(item.label), detail: amount(item.value, item.unit) });
  const section = (name, value, map, empty) =>
    !networkEnabled(widget, name) || value === undefined ? null : value === null ? (
      <>
        <h4>{text(name)}</h4>
        <Problem reason="down" />
      </>
    ) : (
      <Rows title={text(name)} rows={map(value)} empty={text(empty ?? "networkNoData")} />
    );
  return (
    <>
      {section("networkRepos", data.repos, (items) =>
        items
          .filter((item) => !item.private || networkEnabled(widget, "networkPrivateRepos"))
          .map((item) => ({
            id: item.id,
            name: item.name,
            note: relative(item.updated),
            detail: `${text("networkIssues")}: ${amount(item.issues)} · ${text("networkPulls")}: ${amount(item.pulls)}`,
          })),
      )}
      {section("networkActivity", data.version, (item) => [
        { id: "version", name: text("networkVersion"), detail: item.version ?? "—" },
        { id: "updated", name: text("networkUpdated"), detail: relative(item.latest) ?? "—" },
      ])}
      {section("networkUpstreams", data.upstreams, (items) =>
        items.map((item) => ({
          id: item.id,
          name:
            (networkEnabled(widget, "networkUpstreamAddresses") && item.address) ||
            `${text("networkUpstream")} ${item.id + 1}`,
          detail: `${text("networkActiveRequests")}: ${amount(item.requests)} · ${text("networkFailures")}: ${amount(item.fails)}`,
        })),
      )}
      {section("networkFiltering", data.filtering, (items) => items.map(metric))}
      {section("networkClients", data.clients, (items) =>
        items.map((value, i) => ({
          id: i,
          name: `${text("networkClient")} ${i + 1}`,
          detail: amount(value),
        })),
      )}
      {section("networkQueries", data.queries, (item) => [
        { id: "total", name: text("networkTotalQueries"), detail: amount(item.total) },
        ...item.perPeriod.map((value, i) => ({
          id: i,
          name: `${text("networkPeriod")} ${i + 1}`,
          detail: `${amount(value)} / ${amount(item.blocked[i])}`,
        })),
      ])}
      {section("networkResources", data.resources, (items) => items.map(metric))}
      {section("networkInterfaces", data.interfaces, (items) =>
        items.map((item) => ({
          id: item.name,
          name: item.name,
          note: item.type,
          dot: item.disabled ? "off" : item.running === true ? "good" : item.running === false ? "bad" : undefined,
          detail: `↓ ${amount(item.rx, "bytes")} ↑ ${amount(item.tx, "bytes")}`,
        })),
      )}
      {section(
        "networkEntities",
        data.entities,
        (items) =>
          items.map((item) => ({
            id: item.id,
            name: item.name,
            detail: item.state == null ? "—" : [item.state, item.unit].filter(Boolean).join(" "),
          })),
        "networkEntityHelp",
      )}
    </>
  );
}
