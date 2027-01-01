import { useTranslation } from "next-i18next/pages";

import useText from "../text";

import { countOf, MOST } from "./amounts";
import { selectedMediaDetails } from "./media-extra-settings";
import { Rows } from "./rows";
import { Problem, useExtended } from "./use-extended";

// Use the native detailed-widget grid and colors, with the value above its label.
function MetricGrid({ metrics }) {
  if (!metrics.length) return null;
  return (
    <div className="sp-peanut-group mb-1">
      <dl>
        {metrics.map((metric) => (
          <div className="flex flex-col-reverse items-center justify-center text-center" key={metric.id}>
            <dt>{metric.name}</dt>
            <dd>{metric.detail}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function GroupedRows({ rows }) {
  return (
    <ol className="sp-speedtest-history">
      {rows.map((row) => (
        <li key={row.id}>
          <div className="sp-speedtest-header mb-1 break-words">
            {row.dot && <span className="sp-dot-mark" data-kind={row.dot} aria-hidden="true" />}
            <strong>{row.name}</strong>
          </div>
          {row.note && <small className="block break-words mb-1">{row.note}</small>}
          <MetricGrid metrics={row.metrics} />
        </li>
      ))}
    </ol>
  );
}

export default function MediaExtra({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const data = useExtended(widget, 60_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  const label = (name) => (name.startsWith("ext_") ? text(name) : t(name));
  const value = (item) => {
    if (item.format === "scanState")
      return typeof item.value === "boolean" ? text(item.value ? "ext_readingScanning" : "ext_readingIdle") : null;
    if (!Number.isFinite(item.value)) return null;
    if (["ms", "kbps"].includes(item.format)) return `${t("common.number", { value: item.value })} ${item.format}`;
    if (item.format === "estimatedBytes") return `≈ ${t("common.bytes", { value: item.value })}`;
    return t(`common.${item.format}`, { value: item.value });
  };
  const selected = selectedMediaDetails(widget);
  const enabled = (name) => selected.includes(name);
  const metrics = (items) =>
    items
      ?.filter((item) => enabled(item.name) && value(item) !== null)
      .map((item) => ({
        id: item.name,
        name: label(item.name),
        detail: value(item),
      })) ?? [];
  const count = countOf(widget, MOST) ?? 5;
  return data.sections
    .filter((section) => enabled(section.title))
    .map((section) => {
      const summary = metrics(section.metrics);
      const entries = (section.rows ?? []).slice(0, count).map((item) => ({
        ...item,
        name: item.dateISO
          ? new Date(`${item.dateISO}T00:00:00Z`).toLocaleDateString(text.language, {
              dateStyle: "medium",
              timeZone: "UTC",
            })
          : (item.name ?? (item.nameKey ? `${text(item.nameKey)} #${item.number}` : null)),
        dot: widget.type === "jackett" && !enabled("ext_mediaIndexerStatus") ? undefined : item.dot,
        progress: widget.type === "tautulli" && !enabled("ext_mediaProgress") ? null : item.progress,
        note: [
          item.note,
          item.status && enabled("ext_mediaIndexerStatus") && label(item.status),
          item.timestamp &&
            enabled("ext_mediaPlaybackDate") &&
            new Date(item.timestamp * 1000).toLocaleString(text.language),
          ...(item.details ?? [])
            .filter(({ name, value: detail }) => enabled(name) && detail)
            .map(({ name, value: detail }) => `${label(name)}: ${detail}`),
        ]
          .filter(Boolean)
          .join(" · "),
        metrics: metrics(item.metrics),
      }));
      const grouped = entries.some((item) => item.metrics.length);
      return (
        <section key={section.title}>
          <h4>{label(section.title)}</h4>
          <MetricGrid metrics={summary} />
          {grouped ? <GroupedRows rows={entries} /> : <Rows rows={entries} />}
          {!entries.length && !summary.length && (
            <p className="gaming-nobody">{text(section.problem ? "ext_down" : "ext_mediaNoData")}</p>
          )}
        </section>
      );
    });
}
