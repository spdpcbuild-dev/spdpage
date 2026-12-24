import { accessState, lock, setup, unlock } from "spdpage/server/edit-access";
import { withAuth } from "utils/auth";

const status = { ok: 200, short: 422, exists: 409, wrong: 401, wait: 429 };

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.json({ access: accessState(req) });
  if (req.headers["x-spdpage"] !== "1") return res.status(403).json({ error: "Missing request header" });
  if (req.method === "DELETE") {
    lock(req, res);
    return res.json({ access: "locked" });
  }
  if (req.method !== "POST") return res.status(405).end();
  const { password, create } = req.body ?? {};
  const result = create === true ? await setup(req, res, password) : await unlock(req, res, password);
  return res.status(status[result]).json({ result });
}

export default withAuth(handler);
