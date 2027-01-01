import { tracearrProjection, tracearrView } from "./data";

import getServiceWidget from "utils/config/service-helpers";
import { formatApiCall } from "utils/proxy/api-helpers";
import { httpProxy } from "utils/proxy/http";


export default async function tracearrProxyHandler(req, res) {
  const { group, service, index, endpoint } = req.query;
  if (!group || !service || endpoint !== "streams") return res.status(400).json({ error: "Invalid Tracearr endpoint" });
  const widget = await getServiceWidget(group, service, index);
  if (widget?.type !== "tracearr") return res.status(400).json({ error: "Invalid Tracearr configuration" });
  // Only saved mode governs private session fields, not a caller-supplied query.
  const path = tracearrView(widget) === "summary" ? "streams?summary=true" : "streams";
  const url = new URL(formatApiCall("{url}/api/v1/public/{endpoint}", { ...widget, endpoint: path }));
  try {
    const [status, , raw] = await httpProxy(url, {
      method: "GET",
      headers: { "Content-Type": "application/json", ...widget.headers, Authorization: `Bearer ${widget.key}` },
    });
    if (status !== 200) return res.status(status).json({ error: "Tracearr request failed" });
    return res.json(tracearrProjection(raw, widget));
  } catch {
    return res.status(502).json({ error: "Invalid Tracearr response" });
  }
}
