import { useState } from "react";

import { Field, Select } from "../components/fields";
import Toggle from "../components/toggle";
import useText from "../text";

import {
  catalogPageSize,
  chartKey,
  localNode,
  netdataPeriod,
  netdataText,
  parseSelection,
  selectedHosts,
  selectedReadings,
  toggleSelection,
} from "./netdata";
import { catalogGroups, metricName, trafficMetrics } from "./netdata-catalog";
import { useNetdata } from "./netdata-client";

export function NetdataPager({ page, count, size, setPage, text }) {
  const max = Math.max(0, Math.ceil(count / size) - 1);
  return count > size ? (
    <div className="sp-netdata-pages">
      <button type="button" className="sp-button" disabled={!page} onClick={() => setPage(page - 1)}>
        {text("previous")}
      </button>
      <span>
        {page + 1} / {max + 1}
      </span>
      <button type="button" className="sp-button" disabled={page >= max} onClick={() => setPage(page + 1)}>
        {text("next")}
      </button>
    </div>
  ) : null;
}
export default function NetdataEditor({ identity, values, set }) {
  const locale = useText().language;
  const text = (key) => netdataText(locale, key);
  const hosts = selectedHosts(values.netdataHosts);
  const readings = selectedReadings(values.netdataReadings, hosts);
  const charts = parseSelection(values.netdataCharts);
  const [picked, setPicked] = useState(localNode);
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("all");
  const [trafficChoice, setTrafficChoice] = useState("");
  const [requestedPage, setPage] = useState(0);
  const { data: inventory, error: hostError } = useNetdata(identity, "hosts");
  const host = hosts.includes(picked) ? picked : hosts[0];
  const { data: catalog, error: catalogError } = useNetdata(
    host && Array.isArray(inventory) && inventory.some(({ id }) => id === host) ? identity : null,
    "catalog",
    { host },
  );
  const catalogItems = Array.isArray(catalog) ? catalog : [];
  const traffic = trafficMetrics(catalogItems, locale);
  const trafficMetric = traffic.find(({ id }) => id === trafficChoice) ?? traffic[0];
  const trafficId = trafficMetric && chartKey(host, trafficMetric.id);
  const allGroups = catalogGroups(catalogItems, locale);
  const activeCategory = allGroups.some((group) => group.id === category) ? category : "all";
  const groups = catalogGroups(Array.isArray(catalog) ? catalog : [], locale, filter, activeCategory);
  const filtered = groups.flatMap((group) => group.items.map((metric, index) => ({ metric, group, index })));
  const page = Math.min(requestedPage, Math.max(0, Math.ceil(filtered.length / catalogPageSize) - 1));
  if (!identity) return <p className="sp-hint">{text("save")}</p>;
  return (
    <fieldset className="sp-netdata-editor">
      <legend>{text("metrics")}</legend>
      <p className="sp-hint">{text("help")}</p>
      <h4>{text("hosts")}</h4>
      <p className="sp-hint">{text("hostScope")}</p>
      {hostError ? <p>{text("unavailable")}</p> : !inventory ? <p>{text("loading")}</p> : null}
      <div className="sp-checks sp-netdata-host-options">
        {(Array.isArray(inventory) ? inventory : []).map((node) => (
          <Toggle
            key={node.id}
            checked={hosts.includes(node.id)}
            onChange={(next) => {
              set("netdataHosts", toggleSelection(hosts, node.id, next));
              setPage(0);
            }}
          >
            {node.name === localNode ? text("local") : node.name} · {text(node.state)}
          </Toggle>
        ))}
      </div>
      {Array.isArray(inventory) && hosts.length > 0 && (
        <>
          <div className="sp-counts">
            <Select
              label={text("chooseHost")}
              value={host ?? ""}
              onChange={(value) => {
                setPicked(value);
                setCategory("all");
                setTrafficChoice("");
                setPage(0);
              }}
              options={inventory
                .filter(({ id }) => hosts.includes(id))
                .map((node) => [node.id, node.name === localNode ? text("local") : node.name])}
            />
            <Select
              label={text("period")}
              value={String(netdataPeriod(values.netdataPeriod))}
              onChange={(value) => set("netdataPeriod", value)}
              options={[
                ["900", "15 min"],
                ["3600", "1 h"],
                ["21600", "6 h"],
                ["86400", "24 h"],
                ["604800", "7 d"],
              ]}
            />
          </div>
          {trafficMetric && (
            <fieldset className="sp-netdata-traffic">
              <legend>{text("trafficQuick")}</legend>
              <Select
                label={text("trafficSource")}
                value={trafficMetric.id}
                options={traffic.map((metric) => [metric.id, metricName(metric, locale)])}
                onChange={setTrafficChoice}
              />
              <div className="sp-checks">
                <Toggle
                  checked={readings.includes(trafficId)}
                  onChange={(next) => set("netdataReadings", toggleSelection(readings, trafficId, next))}
                >
                  {text("trafficReading")}
                </Toggle>
                <Toggle
                  checked={charts.includes(trafficId)}
                  onChange={(next) => set("netdataCharts", toggleSelection(charts, trafficId, next))}
                >
                  {text("trafficHistory")}
                </Toggle>
              </div>
            </fieldset>
          )}
          <Select
            label={text("category")}
            value={activeCategory}
            onChange={(value) => {
              setCategory(value);
              setPage(0);
            }}
            options={[
              ["all", text("allCategories")],
              ...allGroups.map((group) => [group.id, `${group.label} (${group.items.length})`]),
            ]}
          />
          <Field
            label={text("search")}
            type="search"
            placeholder={text("search")}
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setPage(0);
            }}
          />
          <p className="sp-hint">
            {filtered.length} · {text("chosen")}: {readings.length}/{charts.length}
          </p>
          {catalogError ? (
            <p>{text("unavailable")}</p>
          ) : !catalog ? (
            <p>{text("loading")}</p>
          ) : !filtered.length ? (
            <p>{text("none")}</p>
          ) : null}
          {filtered.slice(page * catalogPageSize, (page + 1) * catalogPageSize).map(({ metric, group, index }, row) => {
            const id = chartKey(host, metric.id);
            return (
              <div key={id}>
                {(row === 0 || index === 0) && (
                  <h4 className="sp-netdata-category">
                    {group.label} · {group.items.length}
                  </h4>
                )}
                <div className="sp-netdata-metric-option">
                  <strong title={metric.id}>{metricName(metric, locale)}</strong>
                  <small title={[metric.id, ...(metric.dimensions ?? [])].join(" · ")}>
                    {[metric.units, metric.dimensions?.slice(0, 5).join(", ")].filter(Boolean).join(" · ")}
                  </small>
                  <div className="sp-checks">
                    <Toggle
                      checked={readings.includes(id)}
                      onChange={(next) => set("netdataReadings", toggleSelection(readings, id, next))}
                    >
                      {text("value")}
                    </Toggle>
                    <Toggle
                      checked={charts.includes(id)}
                      onChange={(next) => set("netdataCharts", toggleSelection(charts, id, next))}
                    >
                      {text("history")}
                    </Toggle>
                  </div>
                </div>
              </div>
            );
          })}
          <NetdataPager page={page} count={filtered.length} size={catalogPageSize} setPage={setPage} text={text} />
        </>
      )}
    </fieldset>
  );
}
