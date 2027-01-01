import { readers } from "spdpage/extended/readers";
import { ReaderError } from "spdpage/gaming/reader";
import { readChoices } from "spdpage/server/store";
import { withAuth } from "utils/auth";
import getServiceWidget from "utils/config/service-helpers";
import { revisionMatches } from "utils/config/widget-revision";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");
const MAX_IMAGE = 3 * 1024 * 1024;

// The browser never gets the key: it asks here, and pictures come through here as well.
async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const { group, service, index, image, revision } = req.query;
  const widget = await getServiceWidget(group, service, index);
  if (!revisionMatches(widget, group, service, index, revision)) {
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(409).end();
  }
  const reader = widget && Object.hasOwn(readers, widget.type) ? readers[widget.type] : null;
  if (!reader || (String(widget.extended) !== "true" && readChoices().preview === "off")) return res.status(404).end();
  try {
    if (image === undefined) {
      res.setHeader("Cache-Control", "no-store");
      return res.json(await reader.read(widget));
    }
    if (typeof image !== "string" || !reader.images?.test(image)) return res.status(400).end();
    const answer = await reader.image(widget, image);
    const type = String(answer.headers["content-type"] ?? "");
    if (!/^image\/(jpe?g|png|webp|gif|avif)\b/.test(type)) return res.status(404).end();
    if (answer.body.length > MAX_IMAGE) return res.status(413).end();
    res.setHeader("Content-Type", type);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, max-age=86400");
    return res.send(answer.body);
  } catch (error) {
    if (!(error instanceof ReaderError)) throw error;
    if (image !== undefined) return res.status(404).end();
    logger.warn("Extended tile '%s': %s", service, error.reason);
    return res.json({ problem: error.reason });
  }
}

export default withAuth(handler);
