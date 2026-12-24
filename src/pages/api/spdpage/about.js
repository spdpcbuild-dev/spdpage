import { aboutMachine } from "spdpage/server/about";
import { requireEdit } from "spdpage/server/edit-access";
import { withAuth } from "utils/auth";

// Details of the machine are only for those who may edit the page.
function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).end();
  return res.json(aboutMachine());
}

export default withAuth(requireEdit(handler));
