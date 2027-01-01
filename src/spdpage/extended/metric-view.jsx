import { useTranslation } from "next-i18next/pages";

import useText from "../text";
import { widgetFieldLabel } from "../widget-localization";

import { useMetricHistory } from "./metric-context";
import { metricFields, metricSeries, selectedMetrics } from "./metric-history";

export function metricLabel(t, id) {
  if (id === "unraid.memoryPercent") return `${t("unraid.memoryUsed")} (%)`;
  if (id === "unraid.arrayUsedPercent") return `${t("unraid.arrayUsed")} (%)`;
  if (id === "unraid.arrayUsedSpace") return t("unraid.arrayUsed");
  return widgetFieldLabel(t, id.split(".")[0], id);
}

export default function MetricHistory({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const context = useMetricHistory();
  const selected = selectedMetrics(widget.type, widget.metricHistory, widget.method);
  if (!context || !selected.length) return null;
  const time = new Intl.DateTimeFormat(text.language, { timeStyle: "medium" });
  return (
    <section className="sp-peanut-charts">
      <h4>{text("metricHistory")}</h4>
      <p className="gaming-note">{text("metricHistoryHint")}</p>
      {selected.map((id) => {
        const label = metricLabel(t, id);
        const unit = metricFields[widget.type][id];
        const format = (value) => {
          if (unit === "watts") return `${t("common.number", { value, maximumFractionDigits: 2 })} W`;
          if (unit === "celsius" || unit === "milliseconds") {
            return t("common.number", {
              value,
              style: "unit",
              unit: unit === "celsius" ? "celsius" : "millisecond",
              maximumFractionDigits: 2,
            });
          }
          return t(unit, { value, maximumFractionDigits: 2, decimals: 2 });
        };
        const series = metricSeries(context.history[id] ?? []);
        return (
          <figure key={id} data-metric-history={id} className="sp-peanut-chart">
            <figcaption>
              {label}
              {series && series.value !== null && <strong>{format(series.value)}</strong>}
            </figcaption>
            {series && (
              <>
                <svg role="img" aria-label={label} viewBox="0 0 300 80" preserveAspectRatio="none">
                  <path d="M4 5H296M4 75H296" fill="none" stroke="currentColor" opacity=".15" />
                  <path
                    d={series.path}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    vectorEffect="non-scaling-stroke"
                  />
                  {series.points.map(({ x, y, at }, index) => (
                    <circle key={`${at}-${index}`} cx={x} cy={y} r="1.7" fill="currentColor" />
                  ))}
                </svg>
                <div className="sp-peanut-axis">
                  <span>
                    {format(series.min)} – {format(series.max)}
                  </span>
                  <span>
                    {time.format(series.first)} – {time.format(series.last)}
                  </span>
                </div>
              </>
            )}
            {(!series || series.value === null) && <p className="gaming-note">{text("metricHistoryUnavailable")}</p>}
          </figure>
        );
      })}
    </section>
  );
}
