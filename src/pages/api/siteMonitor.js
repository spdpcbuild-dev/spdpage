import { performance } from "perf_hooks";

import { withAuth } from "utils/auth";
import { getServiceItem } from "utils/config/service-helpers";
import createLogger from "utils/logger";
import { httpProxy } from "utils/proxy/http";

const logger = createLogger("siteMonitor");

async function handler(req, res) {
  const { groupName, serviceName } = req.query;
  const serviceItem = await getServiceItem(groupName, serviceName);
  if (!serviceItem) {
    logger.debug(`No service item found for group ${groupName} named ${serviceName}`);
    return res.status(400).send({
      error: "Unable to find service, see log for details.",
    });
  }

  // SPDpage: a tile without a check of its own is checked at its link.
  const byLink = !serviceItem.siteMonitor && req.query.link === "1" && /^https?:\/\//i.test(serviceItem.href ?? "");
  const monitorURL = byLink ? serviceItem.href : serviceItem.siteMonitor;

  if (!monitorURL) {
    logger.debug("No http monitor URL specified");
    return res.status(400).send({
      error: "No http monitor URL given",
    });
  }

  try {
    let startTime = performance.now();
    let [status, , data] = await httpProxy(monitorURL, {
      method: "HEAD",
    });
    let endTime = performance.now();

    if (status > 403) {
      // try one more time as a GET in case HEAD is rejected for whatever reason
      startTime = performance.now();
      [status, , data] = await httpProxy(monitorURL);
      endTime = performance.now();
    }

    // A name known to the browser but not to this container says nothing about the application.
    if (byLink && ["ENOTFOUND", "EAI_AGAIN", "EAI_NONAME"].includes(data?.error?.rawError?.code)) {
      return res.status(200).json({ unknown: true });
    }

    return res.status(200).json({
      status,
      latency: endTime - startTime,
    });
  } catch (e) {
    logger.debug("Error attempting http monitor: %s", e);
    return res.status(400).send({
      error: "Error attempting http monitor, see logs.",
    });
  }
}

export default withAuth(handler);
