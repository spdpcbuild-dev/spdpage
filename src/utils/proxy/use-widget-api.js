import useSWR from "swr";

import { formatProxyUrl } from "./api-helpers";

export default function useWidgetAPI(widget, endpoint, queryParams, swrConfig = {}) {
  const { diagnosticRevision, ...config } = swrConfig;
  if (queryParams?.refreshInterval) {
    config.refreshInterval = queryParams.refreshInterval;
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
