import { applyNextAuthEnv } from "utils/env";

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  applyNextAuthEnv();

  // Asked again so that the bundler leaves this out of the edge build.
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    import("spdpage/server/watch").then(({ startWatch }) => startWatch());
  }
}
