import { pulseResourceCounts, pulseSummary } from "./counts";

import { json } from "spdpage/extended/ask";
import getServiceWidget from "utils/config/service-helpers";

export default async function pulseProxyHandler(req, res) {
  const { group, service, index, endpoint } = req.query;
  if (!group || !service || !["api/resources", "api/state/summary"].includes(endpoint))
    return res.status(400).json({ error: "Invalid proxy service type" });
  const widget = await getServiceWidget(group, service, index);
  if (widget?.type !== "pulse") return res.status(403).json({ error: "Invalid proxy service type" });
  try {
    const data = await json(widget, `/${endpoint}`, { headers: { "X-API-Token": widget.key } });
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid data");
    return res.status(200).json(endpoint === "api/state/summary" ? pulseSummary(data) : pulseResourceCounts(data));
  } catch {
    return res.status(502).json({ error: "Pulse unavailable" });
  }
}
