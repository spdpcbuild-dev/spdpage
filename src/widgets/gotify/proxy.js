import { readGotify } from "./read";

import getServiceWidget from "utils/config/service-helpers";

export default async function gotifyProxyHandler(req, res) {
  const { group, service, index, endpoint } = req.query;
  if (!group || !service || !["application", "client", "message"].includes(endpoint))
    return res.status(400).json({ error: "Invalid proxy service type" });
  const widget = await getServiceWidget(group, service, index);
  if (widget?.type !== "gotify") return res.status(403).json({ error: "Invalid proxy service type" });
  try {
    const data = await readGotify(widget, endpoint);
    return res.status(200).json({ count: data.count });
  } catch {
    return res.status(502).json({ error: "Gotify unavailable" });
  }
}
