import { localNode } from "spdpage/extended/netdata";
import { netdataCatalog, netdataHosts, netdataSeries, netdataSummary } from "spdpage/extended/netdata-reader";
import { ReaderError } from "spdpage/gaming/reader";
import { withAuth } from "utils/auth";
import getServiceWidget from "utils/config/service-helpers";
import { revisionMatches } from "utils/config/widget-revision";

export async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const { group, service, index, mode, host, chart, history, reading, period, revision } = req.query;
  if (
    [group, service, mode].some((value) => typeof value !== "string") ||
    (index !== undefined && (typeof index !== "string" || !/^-?\d+$/.test(index)))
  )
    return res.status(400).end();
  const widget = await getServiceWidget(group, service, index);
  if (!revisionMatches(widget, group, service, index, revision)) {
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(409).end();
  }
  if (widget?.type !== "netdata") return res.status(404).end();
  res.setHeader("Cache-Control", "no-store");
  try {
    if (mode === "hosts") {
      const nodes = await netdataHosts({ ...widget, netdataAgents: undefined, netdataHosts: undefined });
      return res.json(nodes.filter(({ id }) => id === localNode));
    }
    if (mode === "summary") return res.json(await netdataSummary(widget));
    if (mode === "catalog" && host === localNode) return res.json(await netdataCatalog(widget, host));
    if (mode === "series" && host === localNode && typeof chart === "string") {
      const series = await netdataSeries(widget, host, chart, history === "true", period);
      if (history === "true" && reading === "true") {
        try {
          const latest = await netdataSeries(widget, host, chart, false, period);
          return res.json({
            ...series,
            latest: Object.fromEntries(
              latest.dimensions.map((name, index) => [name, latest.points.at(-1)?.[index + 1] ?? null]),
            ),
          });
        } catch {
          return res.json({ ...series, latest: {} });
        }
      }
      return res.json(series);
    }
    return res.status(400).end();
  } catch (error) {
    return res
      .status(error instanceof ReaderError && error.reason === "denied" ? 403 : 502)
      .json({ problem: "unavailable" });
  }
}
export default withAuth(handler);
