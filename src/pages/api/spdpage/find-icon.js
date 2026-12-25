import { requireEdit } from "spdpage/server/edit-access";
import { findGameIcons, findIcons } from "spdpage/server/icons";
import { withAuth } from "utils/auth";

async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const text = (value) => (typeof value === "string" ? value.slice(0, 2000) : "");
  if (req.body?.widget) return res.json({ icons: await findGameIcons(text(req.body.widget)) });
  return res.json({ icons: await findIcons({ href: text(req.body?.href), name: text(req.body?.name) }) });
}

export default withAuth(requireEdit(handler));
