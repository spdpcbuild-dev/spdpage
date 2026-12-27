import { discoveryAction, publicDiscovery, saveDiscovery, scanDiscovery } from "spdpage/server/discovery";
import { requireEdit } from "spdpage/server/edit-access";
import { withAuth } from "utils/auth";

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") return res.json(publicDiscovery());
    if (req.method === "PUT") return res.json(saveDiscovery(req.body ?? {}));
    if (req.method === "POST") {
      if (["scan", "add", "addAll"].includes(req.body?.action)) {
        return res.json(
          await scanDiscovery(Date.now(), {
            force: true,
            add: req.body.action === "add" ? [req.body.id] : [],
            addAll: req.body.action === "addAll",
          }),
        );
      }
      return res.json(await discoveryAction(req.body ?? {}));
    }
    return res.status(405).end();
  } catch (error) {
    return res.status(error.code === "changed" ? 409 : 422).json({ error: error.code ?? "write" });
  }
}
export default withAuth(requireEdit(handler));
