import { history } from "spdpage/server/metrics";
import { withAuth } from "utils/auth";

function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" || typeof req.query.host !== "string") return res.status(400).json({ error: "host" });
  return res.json(history(req.query.host));
}

export default withAuth(handler);
