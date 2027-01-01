import useText from "../text";

import { speedtestCount } from "./amounts";
import { Problem, useExtended } from "./use-extended";

const statuses = ["benchmarking", "checking", "completed", "failed", "running", "started", "skipped", "waiting", "queued", "pending"];
const rate = (value) => (value == null ? null : value / 1e6);

export function SpeedtestResults({ results, language, text }) {
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  const units = (value, unit) => (value == null ? "—" : `${number.format(value)} ${unit}`);
  const time = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString(language, { dateStyle: "short", timeStyle: "short" });
  };
  return (
    <>
      <h4>{text("ext_speedtests")}</h4>
      {!results.length && <p className="gaming-nobody">{text("ext_noSpeedtests")}</p>}
      <ol className="sp-speedtest-history">
        {results.map((result) => (
          <li key={result.id}>
            <div className="sp-speedtest-header">
              <strong>#{result.id}</strong>
              {result.status && (
                <span data-status={result.status} className="sp-speedtest-status">
                  {statuses.includes(result.status) ? text(`speedtest_${result.status}`) : result.status}
                </span>
              )}
              {result.time && <small>{time(result.time)}</small>}
            </div>
            <div className="sp-speedtest-server">
              {text("speedtest_server")}: {result.name ?? "—"}
              {result.serverId != null && ` (#${result.serverId})`}
            </div>
            <dl>
              <div>
                <dt>{text("speedtest_download")}</dt>
                <dd>{units(rate(result.download), "Mbit/s")}</dd>
              </div>
              <div>
                <dt>{text("speedtest_upload")}</dt>
                <dd>{units(rate(result.upload), "Mbit/s")}</dd>
              </div>
              <div>
                <dt>{text("speedtest_ping")}</dt>
                <dd>{units(result.ping, "ms")}</dd>
              </div>
              <div>
                <dt>{text("speedtest_loss")}</dt>
                <dd>{units(result.loss, "%")}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>
    </>
  );
}

function Recent({ widget }) {
  const text = useText();
  const data = useExtended(widget, 60_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  return (
    <SpeedtestResults
      results={(data.results ?? []).slice(0, speedtestCount(widget))}
      language={text.language}
      text={text}
    />
  );
}

export default function SpeedtestHistory({ widget }) {
  const text = useText();
  if (Number(widget.version) !== 2) return <p className="gaming-note">{text("countSpeedtestsHelp")}</p>;
  return <Recent widget={widget} />;
}
