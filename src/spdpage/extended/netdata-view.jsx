import { useState } from "react";

import { useChartPolicy } from "../chart-policy";
import useClock from "../clock";
import useText from "../text";

import { useHasChartSession } from "./chart-sessions";
import { useFull } from "./full";
import { chartPageSize, localChoices, netdataPeriod, netdataText } from "./netdata";
import { isTrafficMetric, metricName, trafficDimension, trafficValue } from "./netdata-catalog";
import { useNetdata } from "./netdata-client";
import { NetdataPager } from "./netdata-editor";
import { trafficBitsScale, trafficDisplayUnit, trafficDisplayValue } from "./netdata-units";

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
function Metric({ widget, choice, period, refresh, text, locale, collectOnly = false }) {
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
  if (collectOnly) return null;
  if (!data || error || data.problem)
    return (
      <figure className="sp-netdata-chart">
        <figcaption title={choice.chart}>{metricName({ id: choice.chart, context: choice.chart }, locale)}</figcaption>
        <p>{text(error || data?.problem ? "unavailable" : "loading")}</p>
      </figure>
    );
  const labels = data.dimensions ?? [];
  const scale = isTrafficMetric(data) ? trafficBitsScale(data.units) : null;
  let maxBits = 0;
  if (scale) {
    for (const point of data.points ?? [])
      for (const value of point.slice(1)) {
        if (Number.isFinite(value)) maxBits = Math.max(maxBits, Math.abs(value) * scale);
      }
    for (const value of Object.values(data.latest ?? {})) {
      if (Number.isFinite(value)) maxBits = Math.max(maxBits, Math.abs(value) * scale);
    }
  }
  const units = scale ? trafficDisplayUnit(widget.netdataTrafficUnit, maxBits) : data.units;
  const display = (name, value) => {
    const actual = trafficValue(data, name, value);
    return scale ? trafficDisplayValue(Number.isFinite(actual) ? actual * scale : null, units) : actual;
  };
  const points = (data.points ?? []).map(([time, ...values]) => [
    time,
    ...values.map((value, index) => display(labels[index], value)),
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
      <small>{units}</small>
      {choice.reading && (
        <dl className="sp-netdata-values">
          {shown.map(({ name, index }) => (
            <div key={index}>
              <dt>{trafficDimension(data, name, locale)}</dt>
              <dd>
                {format(data.latest ? display(name, data.latest[name]) : points.at(-1)?.[index + 1])} {units}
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
              {format(range[0])} – {format(range[1])} {units}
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
export function NetdataCollector({ widget }) {
  const policy = useChartPolicy(netdataPeriod(widget.netdataPeriod), 30_000);
  const locale = useText().language;
  return localChoices(widget)
    .filter((choice) => choice.history)
    .map((choice) => (
      <Metric
        key={choice.key}
        widget={widget}
        choice={choice}
        period={policy.seconds}
        refresh={policy.refresh}
        locale={locale}
        collectOnly
      />
    ));
}

export default function NetdataDetails({ widget }) {
  const locale = useText().language;
  const full = useFull();
  const shared = useHasChartSession();
  const policy = useChartPolicy(netdataPeriod(widget.netdataPeriod), 30_000);
  const text = (key) => netdataText(locale, key);
  const [requestedPage, setPage] = useState(0);
  const choices = localChoices(widget);
  const page = Math.min(requestedPage, Math.max(0, Math.ceil(choices.length / chartPageSize) - 1));
  const visible = choices.slice(page * chartPageSize, (page + 1) * chartPageSize);
  return (
    <section className="sp-netdata-details">
      {!choices.length && <p>{text("noSelection")}</p>}
      <div className="sp-netdata-grid">
        {visible.map((choice) => (
          <Metric
            key={choice.key}
            widget={widget}
            choice={choice}
            period={policy.seconds}
            refresh={full && shared && choice.history ? 0 : policy.refresh}
            text={text}
            locale={locale}
          />
        ))}
      </div>
      <NetdataPager page={page} count={choices.length} size={chartPageSize} setPage={setPage} text={text} />
    </section>
  );
}
