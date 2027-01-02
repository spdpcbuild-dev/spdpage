import { readApcStatus } from "./status";

import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";


const logger = createLogger("apcupsProxyHandler");

export default async function apcupsProxyHandler(req, res) {
  const { group, service, index } = req.query;

  if (!group || !service) {
    logger.debug("Invalid or missing service '%s' or group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  const widget = await getServiceWidget(group, service, index);
  if (!widget) {
    logger.debug("Invalid or missing widget for service '%s' in group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  const data = {};

  try {
    const jsonData = await readApcStatus(widget.url);

    data.status = jsonData.STATUS;
    data.load = jsonData.LOADPCT;
    data.bcharge = jsonData.BCHARGE;
    data.timeleft = jsonData.TIMELEFT;
  } catch (e) {
    logger.error(e);
    return res.status(500).json({ error: e.message });
  }

  return res.status(200).send(data);
}
