import { useState } from "react";

import useText from "../text";

import {
  catalogPageSize,
  chartKey,
  filteredCatalog,
  localNode,
  netdataPeriod,
  netdataText,
  parseSelection,
  selectedHosts,
  selectedReadings,
  toggleSelection,
} from "./netdata";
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
function Switch({ checked, change, children }) {
  return (
    <label className="sp-netdata-option">
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => change(event.target.checked)} />
      {children}
    </label>
  );
}
export default function NetdataEditor({ identity, values, set }) {
  const locale = useText().language;
  const text = (key) => netdataText(locale, key);
  const hosts = selectedHosts(values.netdataHosts);
  const readings = selectedReadings(values.netdataReadings, hosts);
  const charts = parseSelection(values.netdataCharts);
  const [picked, setPicked] = useState(localNode);
  const [filter, setFilter] = useState("");
  const [requestedPage, setPage] = useState(0);
  const { data: inventory, error: hostError } = useNetdata(identity, "hosts");
  const host = hosts.includes(picked) ? picked : hosts[0];
  const { data: catalog, error: catalogError } = useNetdata(
    host && Array.isArray(inventory) && inventory.some(({ id }) => id === host) ? identity : null,
    "catalog",
    { host },
  );
  const filtered = filteredCatalog(Array.isArray(catalog) ? catalog : [], filter);
  const page = Math.min(requestedPage, Math.max(0, Math.ceil(filtered.length / catalogPageSize) - 1));
  if (!identity) return <p className="sp-hint">{text("save")}</p>;
  return (
    <fieldset className="sp-netdata-editor">
      <legend>{text("metrics")}</legend>
      <p className="sp-hint">{text("help")}</p>
      <h4>{text("hosts")}</h4>
      {hostError ? <p>{text("unavailable")}</p> : !inventory ? <p>{text("loading")}</p> : null}
      <div className="sp-netdata-host-options">
        {(Array.isArray(inventory) ? inventory : []).map((node) => (
          <Switch
            key={node.id}
            checked={hosts.includes(node.id)}
            change={(next) => {
              set("netdataHosts", toggleSelection(hosts, node.id, next));
              setPage(0);
            }}
          >
            {node.name === localNode ? text("local") : node.name} · {text(node.state)}
          </Switch>
        ))}
      </div>
      {Array.isArray(inventory) && hosts.length > 0 && (
        <>
          <label>
            {text("chooseHost")}{" "}
            <select
              value={host ?? ""}
              onChange={(event) => {
                setPicked(event.target.value);
                setPage(0);
              }}
            >
              {inventory
                .filter(({ id }) => hosts.includes(id))
                .map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.name === localNode ? text("local") : node.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            {text("period")}{" "}
            <select
              value={netdataPeriod(values.netdataPeriod)}
              onChange={(event) => set("netdataPeriod", event.target.value)}
            >
              {[
                [900, "15 min"],
                [3600, "1 h"],
                [21600, "6 h"],
                [86400, "24 h"],
                [604800, "7 d"],
              ].map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <input
            type="search"
            aria-label={text("search")}
            placeholder={text("search")}
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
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
          {filtered.slice(page * catalogPageSize, (page + 1) * catalogPageSize).map((metric) => {
            const id = chartKey(host, metric.id);
            return (
              <div key={id} className="sp-netdata-metric-option">
                <strong>{metric.title}</strong>
                <small>
                  {metric.id} · {metric.units}
                </small>
                <div className="sp-checks">
                  <Switch
                    checked={readings.includes(id)}
                    change={(next) => set("netdataReadings", toggleSelection(readings, id, next))}
                  >
                    {text("value")}
                  </Switch>
                  <Switch
                    checked={charts.includes(id)}
                    change={(next) => set("netdataCharts", toggleSelection(charts, id, next))}
                  >
                    {text("history")}
                  </Switch>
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
