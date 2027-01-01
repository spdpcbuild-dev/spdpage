import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";
import { formatApiCall } from "utils/proxy/api-helpers";
import { httpProxy } from "utils/proxy/http";
import widgets from "widgets/widgets";

const logger = createLogger("xteveProxyHandler");

export default async function xteveProxyHandler(req, res) {
  const { group, service, index } = req.query;

  if (!group || !service) {
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  const widget = await getServiceWidget(group, service, index);
  const api = widgets?.[widget.type]?.api;
  if (!api) {
    return res.status(403).json({ error: "Service does not support API calls" });
  }

  const url = formatApiCall(api, { endpoint: "api/", ...widget });
  const method = "POST";
  const payload = { cmd: "status" };

  if (widget.username && widget.password) {
    const [status, , data] = await httpProxy(url, {
      method,
      body: JSON.stringify({
        cmd: "login",
        username: widget.username,
        password: widget.password,
      }),
    });

    if (status !== 200) {
      logger.debug("Error logging into xteve", status, url);
      return res.status(status).json({ error: { message: `HTTP Error ${status} logging into xteve` } });
    }

    const json = JSON.parse(data.toString());

    if (json?.status !== true) {
      return res.status(401).json({ error: { message: "Authentication failed" } });
    }

    payload.token = json.token;
  }

  const [status, , data] = await httpProxy(url, {
    method,
    body: JSON.stringify(payload),
  });

  if (status !== 200) {
    logger.debug("Error %d calling xteve endpoint %s", status, url);
    return res.status(status).json({ error: { message: `HTTP Error ${status}` } });
  }

  try {
    const parsed = JSON.parse(data.toString());
    if (parsed?.status === false) return res.status(502).json({ error: { message: "xTeVe status unavailable" } });
    const count = (value) => (Number.isFinite(value) && value >= 0 ? value : null);
    return res.status(status).json({
      "streams.all": count(parsed["streams.all"]),
      "streams.active": count(parsed["streams.active"]),
      "streams.xepg": count(parsed["streams.xepg"]),
    });
  } catch {
    return res.status(502).json({ error: { message: "Invalid xTeVe status response" } });
  }
}
