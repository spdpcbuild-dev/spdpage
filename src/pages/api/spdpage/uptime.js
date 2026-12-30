import { publicUpdates } from "spdpage/server/updates";
import { publicUptime, uptimeOf } from "spdpage/server/uptime";
import { withAuth } from "utils/auth";

// Without a name: the last answers of all tiles. With one: also the last day and week of that tile.
function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).end();
  const { group, name } = req.query;
  if (typeof group === "string" && typeof name === "string") {
    return res.json({ uptime: uptimeOf(group, name), update: publicUpdates()[JSON.stringify([group, name])] ?? null });
  }
  const updates = Object.fromEntries(Object.entries(publicUpdates()).map(([key, { to, open }]) => [key, { to, open }]));
  return res.json({ tiles: publicUptime(), updates });
}

export default withAuth(handler);
