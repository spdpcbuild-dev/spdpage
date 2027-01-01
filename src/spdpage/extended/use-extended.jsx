import useSWR from "swr";

import useText from "../text";

import { speedtestCount } from "./amounts";
import { kumaEnabled, kumaHistoryCount } from "./kuma-settings";

export const addressOf = (widget, image) =>
  `/api/spdpage/extended?${new URLSearchParams({
    group: widget.service_group,
    service: widget.service_name,
    index: widget.index,
    ...(image && { image }),
    // Include the configured limit in the cache address so saving a new one immediately reloads history.
    ...(widget.type === "bazarr" && { details: widget.mediaDetails ?? "" }),
    ...(widget.type === "speedtest" && { history: speedtestCount(widget) }),
    ...(widget.type === "uptimekuma" && {
      history: kumaHistoryCount(widget),
      groups: widget.kumaGroups ?? "",
      monitors: widget.kumaMonitors ?? "",
      incidentHistory: Number(kumaEnabled(widget, "kumaIncidentHistory")),
    }),
  })}`;

export function useExtended(widget, refreshInterval) {
  const { data, error } = useSWR(addressOf(widget), { refreshInterval });
  return error ? { problem: "down" } : data;
}

export function Problem({ reason }) {
  const text = useText();
  return <p className="gaming-note">{text(`ext_${reason === "key" ? "key" : "down"}`)}</p>;
}
