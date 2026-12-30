// Problems of hosts for the mark beside the page name, with the time since when they last. The round of the background
// work counts it every minute, so it is known also when no page was open. The limits are those of the notifications.
import { conditions, readAlerts } from "spdpage/server/alerts";
import { shared } from "spdpage/server/shared";

const MINUTE = 60_000;
const state = () => shared("attention", () => ({ ready: false, problems: {} }));
const nameOf = (host) => host.name || "SPDpage";

export function watchHosts(hosts, now = Date.now()) {
  const data = state();
  const list = conditions(hosts, data.problems, readAlerts().thresholds);
  data.problems = Object.fromEntries(
    list.flatMap(({ key, event, bad, on, values }) => {
      const before = data.problems[key];
      if (bad === null) return before ? [[key, before]] : []; // cannot be told now
      return bad ? [[key, { event, on, values, since: before?.since ?? now }]] : [];
    }),
  );
  data.ready = true;
}

// Until the first round nothing is known, which is not the same as no problems.
export function withProblems(hosts, now = Date.now()) {
  const { ready, problems } = state();
  if (!ready) return hosts;
  const all = Object.values(problems);
  return hosts.map((host) => ({
    ...host,
    problems: all
      .filter(({ event, values }) => values.host === nameOf(host) && host.online === (event !== "offline"))
      .map(({ event, on, values: { disk, value }, since }) => ({
        event,
        ...(on === "failing" && { failing: true }),
        ...(disk !== undefined && { disk }),
        ...(Number.isFinite(value) && { value }),
        minutes: Math.floor((now - since) / MINUTE),
      })),
  }));
}
