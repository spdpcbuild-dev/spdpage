import useClock from "../clock";
import useText from "../text";

import { peanutChartCopy, peanutChartSeries } from "./peanut-charts";
import { peanutFieldById, peanutLabel } from "./peanut-fields";

export default function PeanutCharts({ samples, charts, language, interval, refresh = interval }) {
  const hours = useClock();
  const text = useText();
  if (!charts.length) return null;
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  const time = new Intl.DateTimeFormat(language, { timeStyle: interval < 60_000 ? "medium" : "short", ...hours });
  return (
    <section className="sp-peanut-charts">
      <h4>{peanutLabel(peanutChartCopy.title, language)}</h4>
      <p className="gaming-note">{peanutLabel(peanutChartCopy.hint, language)}</p>
      <p className="gaming-note">{`${text("hostsEvery")}: ${text("everyWord")} ${refresh / 1000} s`}</p>
      {charts.map((id) => {
        const { label, unit } = peanutFieldById[id];
        const series = peanutChartSeries(samples, id, 300, 80, interval);
        return (
          <figure key={id} data-chart={id} className="sp-peanut-chart">
            <figcaption>
              {peanutLabel(label, language)}
              {series && (
                <strong>
                  {number.format(series.value)} {unit}
                </strong>
              )}
            </figcaption>
            {series ? (
              <>
                <svg
                  role="img"
                  aria-label={peanutLabel(label, language)}
                  viewBox="0 0 300 80"
                  preserveAspectRatio="none"
                >
                  <path d="M4 5H296M4 75H296" fill="none" stroke="currentColor" opacity=".15" />
                  <path
                    d={series.path}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    vectorEffect="non-scaling-stroke"
                  />
                  {series.points.map(({ x, y, at }) => (
                    <circle key={at} cx={x} cy={y} r="1.7" fill="currentColor" />
                  ))}
                </svg>
                <div className="sp-peanut-axis">
                  <span>
                    {number.format(series.min)} – {number.format(series.max)} {unit}
                  </span>
                  <span>
                    {time.format(series.first)} – {time.format(series.last)}
                  </span>
                </div>
              </>
            ) : (
              <p className="gaming-note">{peanutLabel(peanutChartCopy.waiting, language)}</p>
            )}
          </figure>
        );
      })}
    </section>
  );
}
