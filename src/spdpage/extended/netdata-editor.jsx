import { useState } from "react";

import { Field, Select } from "../components/fields";
import Toggle from "../components/toggle";
import useText from "../text";

import { catalogPageSize, localNode, netdataText, selectedCharts, selectedReadings, toggleSelection } from "./netdata";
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
  const readings = selectedReadings(values.netdataReadings);
  const charts = selectedCharts(values.netdataCharts);
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const [requestedPage, setPage] = useState(0);
  const { data: catalog, error: catalogError } = useNetdata(identity, "catalog", { host: localNode });
  const catalogItems = Array.isArray(catalog) ? catalog : [];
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
      <p className="sp-hint">{text("localHint")}</p>
      <p className="sp-hint">{text("globalCharts")}</p>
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
    </fieldset>
  );
}
