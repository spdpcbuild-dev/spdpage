import { useTranslation } from "next-i18next/pages";
import WidgetHealth from "spdpage/components/widget-health";
import GamingTile from "spdpage/gaming/tile";

import { reasonOf, useWidgetAttention } from "spdpage/attention";
import { widgetState } from "spdpage/diagnostics";
import { useReadTimes, useWidgetMonitor } from "spdpage/widget-monitor";
import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";
const FIELDS = ["level", "progress", "platinum", "gold", "silver", "bronze", "trophies", "plus", "friends"];
const DEFAULT_FIELDS = ["level", "platinum", "trophies", "plus"];
export const KEY_PAGE = "https://ca.account.sony.com/api/v1/ssocookie";
const hasSummary = (data) =>
  Boolean(
    data?.player &&
    typeof data.player === "object" &&
    Array.isArray(data.games) &&
    (data.people == null || (Array.isArray(data.people.list) && Array.isArray(data.people.unknown))),
  );
const validSummary = (data) =>
  hasSummary(data) && !data.error && !data.problem && !(Number.isFinite(data.keyDays) && data.keyDays < 0);
export default function Component({ service }) {
  return <MonitoredComponent key={JSON.stringify(service.widget)} configuredService={service} />;
}
function MonitoredComponent({ configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { record, lastSuccess, revision } = useReadTimes(["summary"]);
  const { data, error, isLoading } = useWidgetAPI(service.widget, "summary", undefined, {
    refreshInterval: 60000,
    onSuccess: record("summary", validSummary),
    diagnosticRevision: revision,
  });
  const malformed = data != null && !data.problem && !hasSummary(data);
  const state = widgetState({
    error: error || malformed,
    problem: data?.problem,
    ready: hasSummary(data),
    keyDays: data?.keyDays,
    loading: data === undefined && isLoading !== false,
  });
  useWidgetMonitor("PSN", state, lastSuccess);
  useWidgetAttention(service.widget, [reasonOf(state)]);
  const number = (value) => (Number.isFinite(value) ? t("common.number", { value }) : "-");
  const values = data?.player && {
    level: number(data.trophies?.level),
    progress: Number.isFinite(data.trophies?.progress) ? t("common.percent", { value: data.trophies.progress }) : "-",
    platinum: number(data.trophies?.platinum),
    gold: number(data.trophies?.gold),
    silver: number(data.trophies?.silver),
    bronze: number(data.trophies?.bronze),
    trophies: number(data.trophies?.total),
    plus: data.player.plus === null ? "-" : t(data.player.plus ? "psn.yes" : "psn.no"),
    friends: number(data.people?.online),
  };
  const tileData =
    !error && !data?.problem && Number.isFinite(data?.keyDays) && data.keyDays < 0 ? { problem: "key" } : data;
  const recognizedProblem = ["down", "key", "limit", "denied", "missing"].includes(tileData?.problem);
  const failure =
    error ||
    ((state === "auth" || state === "down") && !recognizedProblem) ||
    (state === "empty" && data !== undefined);
  return (
    <>
      <WidgetHealth state={state} lastSuccess={lastSuccess} message={Boolean(failure)} />
      {!failure && (
        <GamingTile service={service} data={tileData} texts="psn" fields={FIELDS} values={values} keyPage={KEY_PAGE} />
      )}
    </>
  );
}
