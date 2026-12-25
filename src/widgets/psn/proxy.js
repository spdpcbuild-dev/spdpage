import { PsnError, readPsn } from "./client";

import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";

const logger = createLogger("psnProxyHandler");

export default async function psnProxyHandler(req, res) {
  const { group, service, index } = req.query;
  const widget = await getServiceWidget(group, service, index);
  if (!widget) return res.status(400).json({ error: "Invalid proxy service type" });
  try {
    return res.status(200).json(await readPsn(widget));
  } catch (error) {
    if (!(error instanceof PsnError)) throw error;
    logger.warn("PlayStation Network, service '%s': %s", service, error.reason);
    // the tile explains it in the language of the page
    return res.status(200).json({ problem: error.reason });
  }
}
