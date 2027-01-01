import { useId, useRef, useState } from "react";

import { useChartPolicy } from "../chart-policy";
import useClock from "../clock";
import useText from "../text";

import { chartPageSize, localNode, netdataPeriod, netdataText, selectedHosts, visibleChoices } from "./netdata";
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
export default function NetdataDetails({ widget }) {
  const locale = useText().language;
  const policy = useChartPolicy(netdataPeriod(widget.netdataPeriod), 30_000);
  const text = (key) => netdataText(locale, key);
  const [picked, setPicked] = useState(null);
  const [requestedPage, setPage] = useState(0);
  const tabPrefix = useId();
  const tabs = useRef([]);
  const { data: inventory, error } = useNetdata(widget, "hosts", {}, 30_000);
  const hosts = selectedHosts(widget.netdataHosts);
  const active = hosts.includes(picked) ? picked : hosts[0];
  const choices = visibleChoices(widget, active);
  const page = Math.min(requestedPage, Math.max(0, Math.ceil(choices.length / chartPageSize) - 1));
  const visible = choices.slice(page * chartPageSize, (page + 1) * chartPageSize);
  const nodes = !error && Array.isArray(inventory) ? inventory : [];
  const nodeOf = (id) => nodes.find((host) => host.id === id);
  const name = (id) => {
    const value = nodeOf(id)?.name;
    return !value || value === localNode ? (id === localNode ? text("local") : id) : value;
  };
  const state = (id) => nodeOf(id)?.state ?? "unknown";
  const activeIndex = hosts.indexOf(active);
  const select = (index, focus = false) => {
    setPicked(hosts[index]);
    setPage(0);
    if (focus) tabs.current[index]?.focus();
  };
  const onKey = (event, index) => {
    const next = {
      ArrowLeft: (index + hosts.length - 1) % hosts.length,
      ArrowRight: (index + 1) % hosts.length,
      Home: 0,
      End: hosts.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next, true);
  };
  const unavailable = Boolean(error || (Array.isArray(inventory) && (!nodeOf(active) || state(active) === "offline")));
  return (
    <section className="sp-netdata-details">
      <h4>{text("hosts")}</h4>
      {!hosts.length && <p>{text("noHosts")}</p>}
      <div className="sp-netdata-tabs" role="tablist" aria-label={text("hosts")}>
        {hosts.map((id, index) => (
          <button
            type="button"
            className="sp-netdata-tab"
            key={id}
            role="tab"
            aria-label={`${name(id)} ${text(state(id))}`}
            id={`${tabPrefix}-tab-${index}`}
            aria-controls={`${tabPrefix}-panel`}
            aria-selected={id === active}
            tabIndex={id === active ? 0 : -1}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            onClick={() => select(index)}
            onKeyDown={(event) => onKey(event, index)}
          >
            <span className="sp-netdata-tab-name">{name(id)}</span>
            <small data-state={state(id)}>
              <span aria-hidden="true" />
              {text(state(id))}
            </small>
          </button>
        ))}
      </div>
      {active && (
        <section
          key={active}
          role="tabpanel"
          className="sp-netdata-tab-panel"
          id={`${tabPrefix}-panel`}
          aria-labelledby={`${tabPrefix}-tab-${activeIndex}`}
        >
          <p className="sp-netdata-template-note">{text("sharedMetrics")}</p>
          {!choices.length && <p>{text("noSelection")}</p>}
          {unavailable && <p className="sp-netdata-unavailable">{text("unavailable")}</p>}
          {!inventory && !error && <p>{text("loading")}</p>}
          <div className="sp-netdata-grid">
            {visible.map((choice) =>
              unavailable || !inventory ? (
                <figure className="sp-netdata-chart" key={choice.key}>
                  <figcaption title={choice.chart}>
                    {metricName({ id: choice.chart, context: choice.chart }, locale)}
                  </figcaption>
                  <p>{text(unavailable ? "unavailable" : "loading")}</p>
                </figure>
              ) : (
                <Metric
                  key={choice.key}
                  widget={widget}
                  choice={choice}
                  period={policy.seconds}
                  refresh={policy.refresh}
                  text={text}
                  locale={locale}
                />
              ),
            )}
          </div>
          <NetdataPager page={page} count={choices.length} size={chartPageSize} setPage={setPage} text={text} />
        </section>
      )}
    </section>
  );
}
