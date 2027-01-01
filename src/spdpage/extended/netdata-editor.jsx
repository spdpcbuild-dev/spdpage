import { useState } from "react";

import { Field, Select } from "../components/fields";
import Toggle from "../components/toggle";
import useText from "../text";

import {
  catalogPageSize,
  localNode,
  netdataText,
  selectedCharts,
  selectedHosts,
  selectedReadings,
  toggleSelection,
} from "./netdata";
import NetdataAgentEditor from "./netdata-agent-editor";
import { catalogGroups, metricName, recommendedCatalog, trafficDimension } from "./netdata-catalog";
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
  const readings = selectedReadings(values.netdataReadings);
  const charts = selectedCharts(values.netdataCharts);
  const [picked, setPicked] = useState(localNode);
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const [requestedPage, setPage] = useState(0);
  const { data: inventory, error: hostError, mutate: refreshHosts } = useNetdata(identity, "hosts");
  const host = hosts.includes(picked) ? picked : hosts[0];
  const { data: catalog, error: catalogError } = useNetdata(
    host && Array.isArray(inventory) && inventory.some(({ id }) => id === host) ? identity : null,
    "catalog",
    { host },
  );
  const catalogItems = Array.isArray(catalog) ? catalog : [];
  const visibleHosts = Array.isArray(inventory) ? [...inventory] : [];
  // A disappeared host stays removable from the saved selection.
  for (const id of hosts)
    if (!visibleHosts.some((node) => node.id === id)) visibleHosts.push({ id, name: id, state: "unknown" });
  const saved = [...new Set([...readings, ...charts])];
  const missing = Array.isArray(catalog) ? saved.filter((id) => !catalogItems.some((metric) => metric.id === id)) : [];
  const recommended = recommendedCatalog(catalogItems, saved);
  const visibleCatalog = showAll ? catalogItems : recommended;
  const allGroups = catalogGroups(visibleCatalog, locale);
  const activeCategory = allGroups.some((group) => group.id === category) ? category : "all";
  const groups = catalogGroups(visibleCatalog, locale, filter, activeCategory);
  const filtered = groups.flatMap((group) => group.items.map((metric, index) => ({ metric, group, index })));
  const page = Math.min(requestedPage, Math.max(0, Math.ceil(filtered.length / catalogPageSize) - 1));
  if (!identity) return <p className="sp-hint">{text("save")}</p>;
  return (
    <fieldset className="sp-netdata-editor">
      <legend>{text("metrics")}</legend>
      <p className="sp-hint">{text("sharedHint")}</p>
      <NetdataAgentEditor locale={locale} value={values.netdataAgents} set={set} refresh={refreshHosts} />
      <h4>{text("hosts")}</h4>
      <p className="sp-hint">{text("hostScope")}</p>
      {hostError ? <p>{text("unavailable")}</p> : !inventory ? <p>{text("loading")}</p> : null}
      <div className="sp-checks sp-netdata-host-options">
        {visibleHosts.map((node) => (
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
              label={text("catalogHost")}
              value={host ?? ""}
              onChange={(value) => {
                setPicked(value);
                setCategory("all");
                setPage(0);
              }}
              options={visibleHosts
                .filter(({ id }) => hosts.includes(id))
                .map((node) => [node.id, node.name === localNode ? text("local") : node.name])}
            />
            <p className="sp-hint">{text("globalCharts")}</p>
          </div>
          <div className="sp-netdata-catalog-choice">
            <Toggle
              checked={showAll}
              onChange={(next) => {
                setShowAll(next);
                setCategory("all");
                setPage(0);
              }}
            >
              {text("fullCatalog")} ({catalogItems.length})
            </Toggle>
            <p className="sp-hint">
              {text(showAll ? "fullCatalogHint" : "recommendedHint")} · {recommended.length}
            </p>
          </div>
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
            const id = metric.id;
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
                    {[
                      metric.units,
                      metric.dimensions
                        ?.slice(0, 5)
                        .map((name) => trafficDimension(metric, name, locale))
                        .join(", "),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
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
          {missing.length > 0 && (
            <section>
              <h4>{text("absentMetrics")}</h4>
              {missing.map((id) => (
                <div key={id} className="sp-netdata-metric-option">
                  <strong title={id}>{metricName({ id, context: id }, locale)}</strong>
                  <small>{text("unavailable")}</small>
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
              ))}
            </section>
          )}
          <NetdataPager page={page} count={filtered.length} size={catalogPageSize} setPage={setPage} text={text} />
        </>
      )}
    </fieldset>
  );
}
