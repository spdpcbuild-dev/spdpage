// The Pages build already runs npm run build. In CI, also test the built site
// in a real browser before uploading any artifact. Local builds stay dependency-free.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
if (process.env.GITHUB_ACTIONS === "true") {
  execFileSync("bash", [fileURLToPath(new URL("./theme-shots-ci.sh", import.meta.url))], {
    stdio: "inherit",
    timeout: 420000,
  });
}
