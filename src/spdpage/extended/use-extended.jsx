import useSWR from "swr";

import useText from "../text";

export const addressOf = (widget, image) =>
  `/api/spdpage/extended?${new URLSearchParams({
    group: widget.service_group,
    service: widget.service_name,
    index: widget.index,
    ...(image && { image }),
  })}`;

export function useExtended(widget, refreshInterval) {
  const { data, error } = useSWR(addressOf(widget), { refreshInterval });
  return error ? { problem: "down" } : data;
}

export function Problem({ reason }) {
  const text = useText();
  return <p className="gaming-note">{text(`ext_${reason === "key" ? "key" : "down"}`)}</p>;
}
