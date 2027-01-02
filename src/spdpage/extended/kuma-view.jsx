import { useEffect, useState } from "react";

import { useChartPolicy } from "../chart-policy";
import useText from "../text";

import { useHasChartSession } from "./chart-sessions";
import { useFull } from "./full";
import { kumaEnabled, kumaHistoryCount } from "./kuma-settings";
import { Problem, useExtended } from "./use-extended";

function timeOf(value, language) {
  if (!value) return null;
  // Kuma heartbeat time is UTC SQL format. ISO timestamps with a zone are already explicit.
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(value) ? `${value.replace(" ", "T")}Z` : value;
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(language, { dateStyle: "short", timeStyle: "medium" });
}

function Status({ status, text }) {
  return (
    <span className="sp-kuma-status" data-status={status}>
      {text(`kuma_${status}`)}
    </span>
  );
}

// Real samples only; no interpolation over absent pings. Zero latency is a valid observation.
export function LatencyChart({ history, text, units }) {
  const values = history.map(({ ping }) => ping).filter((ping) => ping != null);
  if (!values.length) return <p className="sp-kuma-empty">{text("kuma_noLatency")}</p>;
  const max = Math.max(...values);
  const x = (index) => (history.length <= 1 ? 100 : 4 + (192 * index) / (history.length - 1));
  const y = (ping) => 57 - (51 * ping) / Math.max(1, max);
  return (
    <figure className="sp-kuma-chart">
      <figcaption>
        {text("kumaChart")} · {units(max, "ms")}
      </figcaption>
      <svg viewBox="0 0 200 60" role="img" aria-label={text("kumaChart")}>
        <path d="M4 57 H196" stroke="currentColor" opacity=".3" fill="none" />
        {history.map(({ ping, status, time }, index) => {
          if (ping == null) return null;
          const previous = { x: x(index), y: y(ping) };
          const before = history[index - 1]?.ping;
          const last = before == null ? null : { x: x(index - 1), y: y(before) };
          return (
            <g key={index} data-status={status}>
              {last && <line x1={last.x} y1={last.y} x2={previous.x} y2={previous.y} stroke="currentColor" />}
              <circle cx={previous.x} cy={previous.y} r="1.5" fill="currentColor">
                <title>{[time, units(ping, "ms")].filter(Boolean).join(" · ")}</title>
              </circle>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function Monitor({ monitor, widget, text, units, policy }) {
  const option = (name) => kumaEnabled(widget, name);
  const history = monitor.history.slice(-kumaHistoryCount(widget));
  const when = timeOf(monitor.time, text.language);
  const chartHistory =
    policy.mode === "legacy"
      ? history
      : history.filter(({ time }) => {
          const iso =
            typeof time === "string" && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(time)
              ? `${time.replace(" ", "T")}Z`
              : time;
          const at = Date.parse(iso);
          return Number.isFinite(at) && at >= policy.now - policy.seconds * 1000;
        });
  return (
    <article className="sp-kuma-monitor">
      <div className="sp-kuma-monitor-head">
        <strong>
          {option("kumaUrl") && monitor.url ? (
            <a href={monitor.url} target="_blank" rel="noopener noreferrer">
              {monitor.name ?? `#${monitor.id}`}
            </a>
          ) : (
            (monitor.name ?? `#${monitor.id}`)
          )}
        </strong>
        {option("kumaStatus") && <Status status={monitor.status} text={text} />}
      </div>
      {option("kumaType") && monitor.type && (
        <small>
          {text("kumaType")}: {monitor.type}
        </small>
      )}
      {option("kumaLastCheck") && when && (
        <small>
          {text("kumaLastCheck")}: {when}
        </small>
      )}
      <dl>
        {option("kumaUptime") && (
          <div>
            <dt>{text("kumaUptime")}</dt>
            <dd>{units(monitor.uptime, "%")}</dd>
          </div>
        )}
        {option("kumaCurrentPing") && (
          <div>
            <dt>{text("kumaCurrentPing")}</dt>
            <dd>{units(monitor.currentPing, "ms")}</dd>
          </div>
        )}
        {option("kumaAveragePing") && (
          <div>
            <dt>{text("kumaAveragePing")}</dt>
            <dd>{units(monitor.averagePing, "ms")}</dd>
          </div>
        )}
      </dl>
      {option("kumaHistory") &&
        (history.length ? (
          <div className="sp-kuma-history" role="list" aria-label={text("kumaHistory")}>
            {history.map(({ status, time, ping }, index) => {
              const title = [timeOf(time, text.language), text(`kuma_${status}`), ping != null && units(ping, "ms")]
                .filter(Boolean)
                .join(" · ");
              return <span key={index} role="listitem" aria-label={title} title={title} data-status={status} />;
            })}
          </div>
        ) : (
          <p className="sp-kuma-empty">{text("kuma_noHistory")}</p>
        ))}
      {option("kumaChart") && <LatencyChart history={chartHistory} text={text} units={units} />}
      {option("kumaCertificate") && (monitor.certificateDays != null || monitor.certificateValid != null) && (
        <p className="sp-kuma-cert">
          {text("kumaCertificate")}:{" "}
          {[
            monitor.certificateDays != null && units(monitor.certificateDays, text("kuma_days")),
            monitor.certificateValid != null && text(monitor.certificateValid ? "kuma_certValid" : "kuma_certInvalid"),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      {option("kumaTags") && Boolean(monitor.tags.length) && (
        <div className="sp-kuma-tags">
          {monitor.tags.map((tag, index) => (
            <span key={index}>
              {tag.name}
              {tag.value && `: ${tag.value}`}
            </span>
          ))}
        </div>
      )}
      {option("kumaUrl") && monitor.url && <small className="sp-kuma-url">{monitor.url}</small>}
    </article>
  );
}

export function KumaResults({ data, widget, text, policy = { mode: "legacy" } }) {
  const option = (name) => kumaEnabled(widget, name);
  const number = new Intl.NumberFormat(text.language, { maximumFractionDigits: 2 });
  const units = (value, unit) => (value == null ? "—" : `${number.format(value)} ${unit}`);
  return (
    <div className="sp-kuma">
      {option("kumaShowMonitors") &&
        (!data.groups.length ? (
          <p className="gaming-note">{text("kuma_noMonitors")}</p>
        ) : (
          data.groups.map((group, index) => (
            <section key={group.id ?? index}>
              {option("kumaShowGroups") && <h4>{group.name ?? text("kumaShowMonitors")}</h4>}
              <div className="sp-kuma-monitors">
                {group.monitors.map((monitor) => (
                  <Monitor
                    key={monitor.id}
                    monitor={monitor}
                    widget={widget}
                    text={text}
                    units={units}
                    policy={policy}
                  />
                ))}
              </div>
            </section>
          ))
        ))}
      {option("kumaIncidents") && (
        <section className="sp-kuma-notices">
          <h4>{text("kumaIncidents")}</h4>
          {!data.incidents.length && <p className="gaming-note">{text("kuma_noIncidents")}</p>}
          {data.incidents.map((incident, index) => (
            <article key={incident.id ?? index}>
              <strong>{incident.title ?? text("kumaIncidents")}</strong>
              {incident.created && <small>{timeOf(incident.created, text.language)}</small>}
              {incident.updated && incident.updated !== incident.created && (
                <small>{timeOf(incident.updated, text.language)}</small>
              )}
              {incident.content && <p>{incident.content}</p>}
            </article>
          ))}
        </section>
      )}
      {option("kumaIncidentHistory") && (
        <section className="sp-kuma-notices">
          <h4>{text("kumaIncidentHistory")}</h4>
          {data.incidentHistory == null ? (
            <p className="gaming-note">{text("kuma_historyUnavailable")}</p>
          ) : !data.incidentHistory.length ? (
            <p className="gaming-note">{text("kuma_noIncidentHistory")}</p>
          ) : (
            data.incidentHistory.map((incident, index) => (
              <article key={incident.id ?? index}>
                <strong>{incident.title ?? text("kumaIncidentHistory")}</strong>
                {incident.active != null && (
                  <small>{text(incident.active ? "kuma_incidentActive" : "kuma_incidentResolved")}</small>
                )}
                {incident.created && <small>{timeOf(incident.created, text.language)}</small>}
                {incident.updated && incident.updated !== incident.created && (
                  <small>{timeOf(incident.updated, text.language)}</small>
                )}
                {incident.content && <p>{incident.content}</p>}
              </article>
            ))
          )}
        </section>
      )}
      {option("kumaMaintenance") && (
        <section className="sp-kuma-notices">
          <h4>{text("kumaMaintenance")}</h4>
          {!data.maintenance.length && <p className="gaming-note">{text("kuma_noMaintenance")}</p>}
          {data.maintenance.map((entry, index) => (
            <article key={entry.id ?? index}>
              <strong>{entry.title ?? text("kumaMaintenance")}</strong>
              {entry.description && <p>{entry.description}</p>}
              {entry.slots.map(({ start, end }, slot) => (
                <small key={slot}>
                  {[timeOf(start, text.language), timeOf(end, text.language)].filter(Boolean).join(" – ")}
                </small>
              ))}
              {!entry.slots.length && entry.dateRange.some(Boolean) && (
                <small>{entry.dateRange.filter(Boolean).join(" – ")}</small>
              )}
              {entry.timezone && <small>{entry.timezone}</small>}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

export function KumaCollector({ widget }) {
  const policy = useChartPolicy(undefined, 60_000);
  useExtended(widget, policy.refresh);
  return null;
}

export default function Kuma({ widget }) {
  const text = useText();
  const policy = useChartPolicy(undefined, 60_000);
  const chartEnabled = kumaEnabled(widget, "kumaChart");
  const full = useFull();
  const shared = useHasChartSession();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!chartEnabled) return undefined;
    const timer = setInterval(() => setNow(Date.now()), policy.refresh);
    return () => clearInterval(timer);
  }, [chartEnabled, policy.refresh]);
  const data = useExtended(widget, chartEnabled ? (full && shared ? 0 : policy.refresh) : 60_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  return <KumaResults data={data} widget={widget} text={text} policy={{ ...policy, now }} />;
}
