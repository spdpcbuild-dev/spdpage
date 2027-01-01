import { useChartPolicy } from "spdpage/chart-policy";

export default function useGlancesChartSettings(chart, refreshInterval, pointsLimit) {
  const policy = useChartPolicy(undefined, refreshInterval);
  if (!chart || policy.mode === "legacy") return { refreshInterval, pointsLimit, policy: null };
  return {
    refreshInterval: policy.refresh,
    pointsLimit: Math.max(2, Math.ceil((policy.seconds * 1000) / policy.sample)),
    policy,
  };
}
