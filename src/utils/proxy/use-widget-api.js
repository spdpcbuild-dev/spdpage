import { useMetricHistory } from "spdpage/extended/metric-context";
import useSWR from "swr";

import { formatProxyUrl } from "./api-helpers";

export default function useWidgetAPI(widget, endpoint, queryParams, swrConfig = {}) {
  const { diagnosticRevision, ...config } = swrConfig;
  const history = useMetricHistory();
  if (queryParams?.refreshInterval) {
    config.refreshInterval = queryParams.refreshInterval;
  }
  // Reuse the widget's normal read-only requests when the owner has opted
  // into charts. Never create an extra background polling stream.
  if (history?.policy && Object.keys(history.fields).length) {
    config.refreshInterval = history.policy.refresh;
    config.dedupingInterval = Math.min(1000, history.policy.refresh / 2);
    config.refreshWhenHidden = true;
    // Record fresh equal-valued JSON replies as actual observations too.
    config.compare = Object.is;
  }
  let url = formatProxyUrl(widget, endpoint, queryParams);
  if (diagnosticRevision) {
    url += `&diagRevision=${encodeURIComponent(diagnosticRevision)}`;
    // Status-aware monitoring without retaining the provider's raw error/URL.
    config.fetcher = async (resource, init) => {
      const response = await fetch(resource, init);
      if (!response.ok) return { error: { status: response.status } };
      if (response.status === 204) return null;
      return response.json();
    };
  }
  if (endpoint === "") {
    url = null;
  }
  const { data, error, mutate, isLoading } = useSWR(url, config);
  // make the data error the top-level error
  return { data, error: data?.error ?? error, mutate, isLoading };
}
