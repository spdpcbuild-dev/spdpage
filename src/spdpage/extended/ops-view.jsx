import { useTranslation } from "next-i18next/pages";
import { useEffect, useState } from "react";

import { useChartPolicy } from "../chart-policy";
import useText from "../text";

import { metricSeries } from "./metric-history";
import { opsLabel, opsSelection } from "./ops-settings";
import { Rows } from "./rows";
import { Problem, useExtended } from "./use-extended";

const dots = {
  up: "good",
  online: "good",
  offline: "bad",
  onBattery: "wait",
  maintenance: "wait",
  producing: "good",
  printing: "good",
  complete: "good",
  shutdown: "bad",
  running: "good",
  healthy: "good",
  unhealthy: "bad",
  dead: "bad",
  restarting: "wait",
  deploying: "wait",
  ok: "good",
  active: "bad",
  alerting: "bad",
  down: "bad",
  error: "bad",
  available: "wait",
  warning: "wait",
  paused: "off",
  suppressed: "off",
  pending: "wait",
  unknown: "off",
};

export default function OpsDetails({ widget }) {
  const { t } = useTranslation();
  const text = useText();
  const policy = useChartPolicy(undefined, 60_000);
  const chartWanted = opsSelection(widget.type, widget.opsDetails).includes("response");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!chartWanted) return undefined;
    const timer = setInterval(() => setNow(Date.now()), policy.refresh);
    return () => clearInterval(timer);
  }, [chartWanted, policy.refresh]);
  const data = useExtended(widget, chartWanted ? policy.refresh : 60_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  const label = (name) => opsLabel(name, text.language);
  const number = (value) => t("common.number", { value, maximumFractionDigits: 2 });
  const date = (value) => new Date(value).toLocaleString(text.language);
  const duration = (value) => t("common.duration", { value });
  const units = {
    number,
    date,
    duration,
    percent: (value) => t("common.percent", { value, maximumFractionDigits: 2 }),
    bytes: (value) => t("common.bytes", { value, maximumFractionDigits: 1 }),
    byterate: (value) => t("common.byterate", { value, maximumFractionDigits: 1 }),
    label,
    text: (value) => value,
    volts: (value) => `${number(value)} V`,
    watts: (value) => `${number(value)} W`,
    wattHours: (value) => `${number(value)} Wh`,
    kilowattHours: (value) => `${number(value)} kWh`,
    amps: (value) => `${number(value)} A`,
    hertz: (value) => `${number(value)} Hz`,
    celsius: (value) => `${number(value)} °C`,
    milliseconds: (value) => `${number(value)} ms`,
    fps: (value) => `${number(value)} FPS`,
    grams: (value) => `${number(value)} g`,
    meters: (value) => `${number(value)} m`,
  };
  const displayName = (row) =>
    row.name || (Number.isInteger(row.id) ? `${label(row.kind)} ${row.id + 1}` : label(row.kind));
  const formatted = (field) => units[field.unit]?.(field.value);
  return (
    <div className="sp-server-readings">
      {data.sections?.map((section) => (
        <section key={section.id}>
          {section.error ? (
            <>
              <h4>{label(section.id)}</h4>
              <Problem reason="down" />
            </>
          ) : (
            <Rows
              title={label(section.id)}
              empty={label("empty")}
              rows={section.rows.map((row) => {
                const scalar = row.fields.length === 1 && row.fields[0].label === row.kind;
                return {
                  id: row.id,
                  name: displayName(row),
                  dot: row.status ? (dots[row.status] ?? "off") : undefined,
                  note: [
                    scalar ? "" : row.fields.map((field) => `${label(field.label)}: ${formatted(field)}`).join(" · "),
                    ...(row.logs ?? []).map(
                      (log) =>
                        `${label(log.state)}: ${date(log.at)}${log.duration !== null ? ` · ${duration(log.duration)}` : ""}`,
                    ),
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  detail: scalar ? formatted(row.fields[0]) : row.status ? label(row.status) : undefined,
                };
              })}
            />
          )}
          {chartWanted &&
            !section.error &&
            section.rows
              .filter((row) => row.kind === "monitor")
              .map((row) => {
                const series = metricSeries(
                  (row.samples ?? []).filter(({ at }) => policy.mode === "legacy" || at >= now - policy.seconds * 1000),
                );
                return (
                  <figure className="sp-peanut-chart" key={row.id}>
                    <figcaption>
                      {displayName(row)} · {label("response")}
                    </figcaption>
                    {!series ? (
                      <p className="gaming-note">{text("metricHistoryUnavailable")}</p>
                    ) : (
                      <>
                        <svg
                          role="img"
                          aria-label={`${displayName(row)} · ${label("response")}`}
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
                          {series.points.map(({ x, y, at }, i) => (
                            <circle key={`${at}-${i}`} cx={x} cy={y} r="1.7" fill="currentColor" />
                          ))}
                        </svg>
                        <div className="sp-peanut-axis">
                          <span>
                            {number(series.min)} – {number(series.max)} ms
                          </span>
                          <span>
                            {date(series.first)} – {date(series.last)}
                          </span>
                        </div>
                      </>
                    )}
                  </figure>
                );
              })}
        </section>
      ))}
    </div>
  );
}
