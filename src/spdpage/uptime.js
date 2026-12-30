// What the server knows about the applications: whether they answer and whether there is a newer version.
import useSWR from "swr";

import { useAppearance } from "./context";

const none = {};

export function useTileState(group, name, on = true) {
  const { active, appearance } = useAppearance();
  const wanted = on && active && (appearance.uptime === "show" || appearance.updates === "show");
  const { data } = useSWR(wanted ? "/api/spdpage/uptime" : null, {
    refreshInterval: (appearance?.uptimeEvery ?? 60) * 1000,
  });
  if (!wanted || !data) return none;
  const key = JSON.stringify([group ?? "", name]);
  return {
    uptime: appearance.uptime === "show" ? data.tiles?.[key] : undefined,
    update: appearance.updates === "show" ? data.updates?.[key] : undefined,
  };
}

export function useTileDetails(group, name) {
  const { appearance } = useAppearance();
  const { data } = useSWR(`/api/spdpage/uptime?${new URLSearchParams({ group: group ?? "", name })}`, {
    refreshInterval: (appearance?.uptimeEvery ?? 60) * 1000,
  });
  return {
    uptime: appearance?.uptime === "show" ? data?.uptime : null,
    update: appearance?.updates === "show" ? data?.update : null,
  };
}
