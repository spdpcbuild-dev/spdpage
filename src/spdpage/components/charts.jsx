import { useEffect, useRef, useState } from "react";
import useSWR from "swr";

import useText from "../text";

const HEIGHT = 128;
const edges = { top: 10, right: 6, bottom: 22, left: 34 };
const DAY = 24 * 60 * 60 * 1000;

function useWidth() {
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  return [box, width];
}

// A line stops where nothing was measured.
export function runs(points, step) {
  const result = [];
  let last = null;
  points.forEach(([time, value]) => {
    if (value === null) {
      last = null;
      return;
    }
    if (last === null || time - last > step * 1.5) result.push([]);
    result.at(-1).push([time, value]);
    last = time;
  });
  return result;
}

export function temperatureRange(values, limit) {
  const low = Math.floor((Math.min(...values) - 5) / 10) * 10;
  const high = Math.ceil((Math.max(...values) + 5) / 10) * 10;
  // The warning level is drawn when the readings come near it.
  return [Math.max(0, low), limit - high <= 10 ? Math.max(high, limit + 5) : high];
}

function Chart({ label, unit, points, step, range, limit, language, now }) {
  const text = useText();
  const [box, width] = useWidth();
  const [at, setAt] = useState(null);
  const measured = points.filter(([, value]) => value !== null);
  const values = measured.map(([, value]) => value);
  const show = (value) => `${value.toLocaleString(language, { maximumFractionDigits: 1 })}${unit}`;
  const clock = (time) => new Date(time).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });
  const [low, high] = values.length ? range(values) : [0, 100];
  const from = now - DAY;
  const inner = Math.max(1, width - edges.left - edges.right);
  const x = (time) => edges.left + ((time - from) / DAY) * inner;
  const y = (value) => edges.top + (1 - (value - low) / (high - low)) * (HEIGHT - edges.top - edges.bottom);
  const lines = runs(points, step);
  const path = (run) => run.map(([time, value], index) => `${index ? "L" : "M"}${x(time)},${y(value)}`).join("");
  const hours = [0, 6, 12, 18].map((hour) => {
    const first = new Date(from);
    first.setMinutes(0, 0, 0);
    first.setHours(Math.ceil((first.getHours() + 1) / 6) * 6);
    return first.getTime() + hour * 60 * 60 * 1000;
  });
  const nearest = (clientX) => {
    const time = from + ((clientX - box.current.getBoundingClientRect().left - edges.left) / inner) * DAY;
    return measured.reduce((best, point) => (Math.abs(point[0] - time) < Math.abs(best[0] - time) ? point : best));
  };
  const average = values.reduce((sum, value) => sum + value, 0) / (values.length || 1);

  return (
    <figure className="sp-chart">
      <figcaption>
        <b>{label}</b>
        {values.length > 0 && (
          <span>
            {text("chartLow")} {show(Math.min(...values))} · {text("chartAverage")} {show(average)} ·{" "}
            {text("chartHigh")} {show(Math.max(...values))}
          </span>
        )}
      </figcaption>
      <div ref={box}>
        {width > 0 && values.length > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`${label}, ${text("lastDay")}`}
            onPointerMove={(event) => setAt(nearest(event.clientX))}
            onPointerDown={(event) => setAt(nearest(event.clientX))}
            onPointerLeave={() => setAt(null)}
          >
            {[low, (low + high) / 2, high].map((value) => (
              <g key={value}>
                <line className="sp-grid" x1={edges.left} x2={width - edges.right} y1={y(value)} y2={y(value)} />
                <text x={edges.left - 6} y={y(value) + 4} textAnchor="end">
                  {Math.round(value)}
                </text>
              </g>
            ))}
            {hours
              .filter((time) => x(time) > edges.left + 14 && x(time) < width - 18)
              .map((time) => (
                <text key={time} x={x(time)} y={HEIGHT - 5} textAnchor="middle">
                  {clock(time)}
                </text>
              ))}
            {limit > low && limit < high && (
              <line className="sp-limit" x1={edges.left} x2={width - edges.right} y1={y(limit)} y2={y(limit)} />
            )}
            {lines.map((run) => (
              <g key={run[0][0]}>
                {run.length > 1 && (
                  <path
                    className="sp-area"
                    d={`${path(run)}L${x(run.at(-1)[0])},${y(low)}L${x(run[0][0])},${y(low)}Z`}
                  />
                )}
                {run.length > 1 ? (
                  <path className="sp-line" d={path(run)} />
                ) : (
                  <circle className="sp-dot" cx={x(run[0][0])} cy={y(run[0][1])} r="2.5" />
                )}
              </g>
            ))}
            {at && (
              <>
                <line className="sp-cross" x1={x(at[0])} x2={x(at[0])} y1={edges.top} y2={HEIGHT - edges.bottom} />
                <circle className="sp-dot" cx={x(at[0])} cy={y(at[1])} r="4.5" />
              </>
            )}
          </svg>
        )}
        {at && (
          <p className="sp-tip" style={{ left: Math.min(Math.max(x(at[0]), 62), Math.max(62, width - 62)) }}>
            <b>{show(at[1])}</b> {clock(at[0])}
          </p>
        )}
        {values.length === 0 && <p className="sp-hint">{text("noData")}</p>}
      </div>
    </figure>
  );
}

export default function Charts({ host }) {
  const text = useText();
  const { data } = useSWR(`/api/spdpage/metrics?${new URLSearchParams({ host: host.name })}`, {
    refreshInterval: 60_000,
  });
  if (!data) return null;
  const { points = [], step = 1 } = data;
  if (!points.length) return <p className="sp-hint">{text("chartsSoon")}</p>;
  const now = Math.max(points.at(-1)[0] + step, points[0][0] + step);
  const of = (index) => points.map((point) => [point[0], point[index]]);
  const shared = { step, language: text.language, now };
  return (
    <div className="sp-charts" aria-label={text("lastDay")} role="group">
      <Chart {...shared} label="CPU" unit="%" points={of(1)} range={() => [0, 100]} />
      <Chart {...shared} label={text("memory")} unit="%" points={of(2)} range={() => [0, 100]} />
      <Chart
        {...shared}
        label={text("temperature")}
        unit="°C"
        points={of(3)}
        range={(values) => temperatureRange(values, host.warnTemperature)}
        limit={host.warnTemperature}
      />
    </div>
  );
}
