import useSWR from "swr";

export function netdataAddress(widget, mode, parameters = {}) {
  if (!widget?.service_group || !widget?.service_name) return null;
  return `/api/spdpage/netdata?${new URLSearchParams({
    group: widget.service_group,
    service: widget.service_name,
    ...(widget.index != null ? { index: widget.index } : {}),
    mode,
    ...parameters,
    ...(widget.configurationRevision && { revision: widget.configurationRevision }),
  })}`;
}
export function useNetdata(widget, mode, parameters = {}, refreshInterval = 0) {
  const address = netdataAddress(widget, mode, parameters);
  return useSWR(address, {
    refreshInterval,
    ...(refreshInterval > 0 && { dedupingInterval: Math.min(1000, refreshInterval / 2), refreshWhenHidden: true }),
    revalidateOnFocus: false,
    fetcher: async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Netdata unavailable");
      return response.json();
    },
  });
}
