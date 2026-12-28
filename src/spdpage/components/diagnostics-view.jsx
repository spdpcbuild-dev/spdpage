import useSWR from "swr";

import { request } from "../context";
import { diagnosticReport } from "../diagnostics";
import useText from "../text";
import { useWidgetSnapshot } from "../widget-monitor";

import { duration } from "./hosts";
import { ReadAge } from "./widget-health";

async function readInfo(url) {
  const result = await request(url);
  if (!result.ok) throw new Error("diagnostics");
  return result.data;
}

export default function DiagnosticsView() {
  const text = useText();
  const widgets = useWidgetSnapshot();
  const { data, error, mutate, isValidating } = useSWR("/api/spdpage/diagnostics", readInfo, {
    shouldRetryOnError: false,
  });
  const rows = data && [
    ["SPDpage", data.version],
    [text("aboutArchitecture"), data.arch],
    [text("aboutAppUptime"), duration(data.uptimeSeconds, text)],
    [text("aboutAppMemory"), `${data.memoryMiB} MiB`],
    [text("diagYaml"), data.yamlErrors],
    [text("diagBackup"), data.lastBackup ? new Date(data.lastBackup).toLocaleString(text.language) : text("noData")],
  ];
  const report = data && !error && JSON.stringify(diagnosticReport(data, widgets), null, 2);
  return (
    <section className="sp-card sp-facts">
      <button type="button" className="sp-button" disabled={isValidating} onClick={() => mutate()}>
        {text(isValidating ? "diag_pending" : "diagRetry")}
      </button>
      {error && <p role="alert">{text("diag_down")}</p>}
      {report && (
        <>
          <dl>
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <h4>{text("diagLive")}</h4>
          {!widgets.length && <p>{text("noData")}</p>}
          <dl>
            {widgets.map(({ type, state, lastSuccess }, index) => (
              <div key={`${type}-${index}`}>
                <dt>{type}</dt>
                <dd>
                  {text(`diag_${state}`)} · <ReadAge lastSuccess={lastSuccess} />
                </dd>
              </div>
            ))}
          </dl>
          <a
            className="sp-button"
            download="spdpage.json"
            href={`data:application/json;charset=utf-8,${encodeURIComponent(report)}`}
          >
            {text("diagReport")}
          </a>
        </>
      )}
    </section>
  );
}
