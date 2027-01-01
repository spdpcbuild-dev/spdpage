import { useAppearance } from "./context";

export const DAY_SECONDS = 86400;
export const LIVE_POINTS = 60;

// All SPDpage charts use the same appearance setting. A source may publish
// readings less frequently; polling never manufactures missing history.
export function chartPolicy(appearance, fallbackPeriod = DAY_SECONDS, fallbackRefresh = 30_000) {
  if (!appearance)
    return { mode: "legacy", seconds: fallbackPeriod, refresh: fallbackRefresh, sample: fallbackRefresh };
  const seconds = Number(appearance.hostsEvery);
  const configured = Number.isInteger(seconds) && seconds >= 1 && seconds <= 10 ? seconds : 0;
  const live = appearance.hostCharts === "live";
  const refresh = (configured || (live ? 2 : 60)) * 1000;
  return {
    mode: live ? "live" : "day",
    seconds: live ? (LIVE_POINTS * refresh) / 1000 : DAY_SECONDS,
    refresh,
    sample: live ? refresh : Math.max(refresh, 60_000),
  };
}
export function useChartPolicy(fallbackPeriod, fallbackRefresh) {
  const { appearance } = useAppearance();
  return chartPolicy(appearance, fallbackPeriod, fallbackRefresh);
}
