import { useTranslation } from "next-i18next/pages";
import { useId } from "react";

import { useChartPolicy } from "../chart-policy";
import useText from "../text";

import { useChartSession } from "./chart-sessions";
import { useFull } from "./full";
import PeanutCharts from "./peanut-chart-view";
import { appendPeanutSample, PEANUT_INTERVAL, PEANUT_LIMIT, selectedPeanutCharts } from "./peanut-charts";
import {
  compactPeanutFields,
  peanutCopy,
  peanutGroups,
  peanutLabel,
  peanutReading,
  selectedCompactPeanutFields,
  selectedPeanutFields,
} from "./peanut-fields";

import useWidgetAPI from "utils/proxy/use-widget-api";

const emptySession = Object.freeze({ samples: [], reading: undefined });

export function usePeanutSession(widget) {
  const identity = JSON.stringify([
    widget.connectionRevision,
    widget.service_group,
    widget.service_name,
    widget.index,
    widget.url,
    widget.key,
  ]);
  return useChartSession(`peanut:${widget.index ?? 0}`, identity, emptySession);
}

export default function PeanutDetails({ widget, collectOnly = false }) {
  // Remount if the editor changes the service identity or toggles chart collection.
  const key = JSON.stringify([widget.service_group, widget.service_name, widget.index, widget.peanutCharts]);
  return <PeanutContent key={key} widget={widget} collectOnly={collectOnly} />;
}

function PeanutContent({ widget, collectOnly }) {
  const text = useText();
  const { t } = useTranslation();
  const charts = selectedPeanutCharts(widget.peanutCharts);
  const policy = useChartPolicy(3600, PEANUT_INTERVAL);
  const limit =
    policy.mode === "legacy" ? PEANUT_LIMIT : Math.max(2, Math.ceil((policy.seconds * 1000) / policy.sample));
  const visible = (readings) =>
    readings.filter(({ at }) => at >= (readings.at(-1)?.at ?? 0) - policy.seconds * 1000).slice(-limit);
  const seriesId = useId();
  const { value: session, set, shared } = usePeanutSession(widget);
  const full = useFull();
  const collect = charts.length > 0 && (!full || !shared);
  const samples = session.samples;
  // With no charts the compact and extended values share SWR's cache.
  // Chart polling uses the same GET endpoint and receives actual successful responses.
  // The query ID isolates the tile collector from another independently mounted tile.
  const result = useWidgetAPI(
    widget,
    charts.length && !collect ? "" : "devices",
    collect ? { refreshInterval: policy.refresh, seriesId, chartMode: policy.mode } : undefined,
    collect
      ? {
          // SWR normally deduplicates requests for two seconds. This private series has its own cadence,
          // and changing the mode must also revalidate when the chosen refresh interval stays the same.
          dedupingInterval: 0,
          refreshWhenHidden: true,
          revalidateOnMount: true,
          onSuccess: (reading) =>
            set((old) => ({
              reading,
              samples: visible(appendPeanutSample(old.samples, reading, Date.now(), policy.sample * 0.9, limit)),
            })),
        }
      : {},
  );

  if (collectOnly) return null;
  const data = charts.length && !collect ? session.reading : result.data;
  const error = result.error || data?.error;
  if (error || !data)
    return charts.length ? (
      <PeanutCharts
        samples={visible(samples)}
        charts={charts}
        language={text.language}
        interval={policy.sample}
        refresh={policy.refresh}
      />
    ) : null;
  const chosen = new Set(selectedPeanutFields(widget.peanutDetails));
  const compact = new Set(selectedCompactPeanutFields(widget.fields));
  compactPeanutFields.forEach(([field, id]) => {
    if (compact.has(field)) chosen.delete(id);
  });
  const status = (value) =>
    ({ OL: t("peanut.online"), OB: t("peanut.on_battery"), LB: t("peanut.low_battery") })[value] ?? value;
  const groups = peanutGroups
    .map((group) => ({
      ...group,
      readings: group.fields
        .filter(({ id }) => chosen.has(id))
        .flatMap((field) => {
          const value = peanutReading(data, field, text.language, status);
          return value === null ? [] : [{ ...field, value }];
        }),
    }))
    .filter(({ readings }) => readings.length);

  if (!groups.length && !charts.length) return null;
  return (
    <div className="sp-peanut-details">
      {groups.length > 0 && <h4>{peanutLabel(peanutCopy.title, text.language)}</h4>}
      {groups.map(({ id, label, readings }) => (
        <section key={id} className="sp-peanut-group">
          <h5>{peanutLabel(label, text.language)}</h5>
          <dl>
            {readings.map((field) => (
              <div key={field.id}>
                <dt>{peanutLabel(field.label, text.language)}</dt>
                <dd>{field.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <PeanutCharts
        samples={visible(samples)}
        charts={charts}
        language={text.language}
        interval={policy.sample}
        refresh={policy.refresh}
      />
    </div>
  );
}
