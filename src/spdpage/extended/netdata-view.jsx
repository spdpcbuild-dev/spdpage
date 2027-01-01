import { useState } from "react";

import { useChartPolicy } from "../chart-policy";
import useClock from "../clock";
import useText from "../text";

import { chartPageSize, localNode, netdataPeriod, netdataText, selectedHosts, visibleChoices } from "./netdata";
import { metricName, trafficDimension, trafficValue } from "./netdata-catalog";
import { useNetdata } from "./netdata-client";
import { NetdataPager } from "./netdata-editor";

const colors = ["#2fbf91", "#60a5fa", "#a78bfa", "#f59e0b", "#f87171", "#22d3ee"];
export function historyPath(points, index, range) {
  if (!points.length) return "";
  const from = points[0][0],
    to = points.at(-1)[0];
  let path = "",
    previous = false;
  for (const point of points) {
    const value = point[index + 1];
    if (!Number.isFinite(value)) {
      previous = false;
      continue;
    }
    const x = to === from ? 150 : 4 + ((point[0] - from) / (to - from)) * 292;
    const y = range[0] === range[1] ? 40 : 5 + ((range[1] - value) / (range[1] - range[0])) * 70;
    path += `${previous ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)} `;
    previous = true;
  }
  return path.trim();
}
function Metric({ widget, choice, period, refresh, text, locale }) {
  const hours = useClock();
  const [dimensionPage, setDimensionPage] = useState(0);
  const { data, error } = useNetdata(
    widget,
    "series",
    {
      host: choice.host,
      chart: choice.chart,
      history: String(choice.history),
      reading: String(choice.reading),
      period: String(period),
    },
    refresh,
  );
  if (!data || error || data.problem)
    return (
      <figure className="sp-netdata-chart">
        <figcaption>{choice.chart}</figcaption>
        <p>{text(error || data?.problem ? "unavailable" : "loading")}</p>
      </figure>
    );
  const labels = data.dimensions ?? [];
  const points = (data.points ?? []).map(([time, ...values]) => [
    time,
    ...values.map((value, index) => trafficValue(data, labels[index], value)),
  ]);
  const page = Math.min(dimensionPage, Math.max(0, Math.ceil(labels.length / 8) - 1));
  const shown = labels.map((name, index) => ({ name, index })).slice(page * 8, (page + 1) * 8);
  const values = shown.flatMap(({ index }) => points.map((point) => point[index + 1]).filter(Number.isFinite));
  const range = values.reduce(([min, max], v) => [Math.min(min, v), Math.max(max, v)], [Infinity, -Infinity]);
  const format = (v) =>
    Number.isFinite(v) ? new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v) : "—";
  const time = (v) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: "short",
      timeStyle: period <= 600 ? "medium" : "short",
      ...hours,
    }).format(new Date(v * 1000));
  return (
    <figure className="sp-netdata-chart">
      <figcaption title={data.id}>{metricName(data, locale)}</figcaption>
      <small>{data.units}</small>
      {choice.reading && (
        <dl className="sp-netdata-values">
          {shown.map(({ name, index }) => (
            <div key={index}>
              <dt>{trafficDimension(data, name, locale)}</dt>
              <dd>
                {format(trafficValue(data, name, data.latest ? data.latest[name] : points.at(-1)?.[index + 1]))}{" "}
                {data.units}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {choice.history && values.length > 0 && (
        <>
          <svg viewBox="0 0 300 80" role="img" aria-label={metricName(data, locale)} preserveAspectRatio="none">
            <path d="M4 5H296M4 75H296" fill="none" stroke="currentColor" opacity=".2" />
            {shown.map(({ name, index }, i) => (
              <path
                key={index}
                aria-label={trafficDimension(data, name, locale)}
                d={historyPath(points, index, range)}
                fill="none"
                stroke={colors[i % colors.length]}
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          <div className="sp-netdata-axis">
            <span>
              {format(range[0])} – {format(range[1])} {data.units}
            </span>
            <span>
              {time(points[0][0])} – {time(points.at(-1)[0])}
            </span>
          </div>
          <ul className="sp-netdata-legend">
            {shown.map(({ name, index }, i) => (
              <li key={index}>
                <span style={{ color: colors[i % colors.length] }}>●</span> {trafficDimension(data, name, locale)}
              </li>
            ))}
          </ul>
        </>
      )}
      {!points.length && <p>{text("none")}</p>}
      <NetdataPager page={page} count={labels.length} size={8} setPage={setDimensionPage} text={text} />
    </figure>
  );
}
export default function NetdataDetails({ widget }) {
  const locale = useText().language;
  const policy = useChartPolicy(netdataPeriod(widget.netdataPeriod), 30_000);
  const text = (key) => netdataText(locale, key);
  const [requestedPage, setPage] = useState(0);
  const { data: inventory, error } = useNetdata(widget, "hosts", {}, 30_000);
  const hosts = selectedHosts(widget.netdataHosts);
  const choices = visibleChoices(widget);
  const page = Math.min(requestedPage, Math.max(0, Math.ceil(choices.length / chartPageSize) - 1));
  const visible = choices.slice(page * chartPageSize, (page + 1) * chartPageSize);
  const nodes = !error && Array.isArray(inventory) ? inventory : [];
  const name = (id) => nodes.find((host) => host.id === id)?.name ?? (id === localNode ? text("local") : id);
  return (
    <section className="sp-netdata-details">
      <h4>{text("hosts")}</h4>
      {error ? <p>{text("unavailable")}</p> : !inventory ? <p>{text("loading")}</p> : null}
      <ul className="sp-netdata-host-list">
        {nodes.map((node) => (
          <li key={node.id}>
            <span>{node.name === localNode ? text("local") : node.name}</span>
            <small data-state={node.state}>
              {text(node.state)}
              {hosts.includes(node.id) ? ` · ${text("chosen")}` : ""}
            </small>
          </li>
        ))}
      </ul>
      {!choices.length && <p>{text("noSelection")}</p>}
      {hosts
        .filter((id) => visible.some(({ host }) => host === id))
        .map((id) => (
          <section key={id}>
            <h4>{name(id)}</h4>
            <div className="sp-netdata-grid">
              {visible
                .filter(({ host }) => host === id)
                .map((choice) => (
                  <Metric
                    key={choice.key}
                    widget={widget}
                    choice={choice}
                    period={policy.seconds}
                    refresh={policy.refresh}
                    text={text}
                    locale={locale}
                  />
                ))}
            </div>
          </section>
        ))}
      <NetdataPager page={page} count={choices.length} size={chartPageSize} setPage={setPage} text={text} />
    </section>
  );
}
