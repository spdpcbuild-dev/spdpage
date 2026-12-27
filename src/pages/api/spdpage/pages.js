import { familyView } from "spdpage/family";
import { lookOfFile } from "spdpage/server/config-edit";
import { canEdit, requireEdit } from "spdpage/server/edit-access";
import { deletePage, readPages, savePage, setPageTheme } from "spdpage/server/family";
import { withAuth } from "utils/auth";
import { bookmarksResponse, servicesResponse } from "utils/config/api-response";
import createLogger from "utils/logger";

const logger = createLogger("spdpage");

const change = requireEdit((req, res) => {
  try {
    const { action, page, before, slug } = req.body ?? {};
    if (action === "save") return res.json({ pages: savePage(page, before) });
    if (action === "look") return res.json(lookOfFile(req.body.settings));
    if (action === "delete") return res.json({ pages: deletePage(slug) });
    return res.status(422).json({ error: "shape" });
  } catch (error) {
    if (error.code && !error.errno) return res.status(422).json({ error: error.code, detail: error.message });
    logger.error("Could not save the pages: %s", error.message);
    return res.status(500).json({ error: "write" });
  }
});

// Same authentication and CSRF protection as other page writes, but no editor access is required.
function changeTheme(req, res) {
  if (req.headers?.["x-spdpage"] !== "1") return res.status(403).json({ error: "Missing request header" });
  try {
    const { slug, theme } = req.body;
    if (Object.keys(req.body).some((key) => !["action", "slug", "theme"].includes(key))) {
      return res.status(422).json({ error: "shape" });
    }
    return res.json({ theme: setPageTheme(slug, theme) });
  } catch (error) {
    if (error.code === "missing") return res.status(404).json({ error: "missing" });
    if (error.code && !error.errno) return res.status(422).json({ error: error.code });
    logger.error("Could not save the family page theme: %s", error.message);
    return res.status(500).json({ error: "write" });
  }
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "POST") return req.body?.action === "theme" ? changeTheme(req, res) : change(req, res);
  if (req.method !== "GET") return res.status(405).end();
  const { page: slug } = req.query;
  if (slug === undefined) {
    const pages = readPages();
    if (req.query.edit === "1") {
      if (!canEdit(req)) return res.status(401).json({ error: "locked" });
      return res.json({ pages });
    }
    return res.json({ pages: pages.map(({ slug: address, name }) => ({ slug: address, name })) });
  }
  const page = readPages().find((item) => item.slug === slug);
  if (!page) return res.status(404).json({ error: "missing" });
  const [services, bookmarks] = await Promise.all([servicesResponse(), bookmarksResponse()]);
  return res.json(familyView(page, services, bookmarks));
}

export default withAuth(handler);
