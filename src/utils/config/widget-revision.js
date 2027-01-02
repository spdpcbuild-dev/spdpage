import { AsyncLocalStorage } from "node:async_hooks";
import { createHmac, randomBytes } from "node:crypto";

// Server-only process secret; revisions cannot be used to guess a widget's URL or credentials.
// Share it between Next.js route bundles in the same process, including development reloads.
const stateKey = Symbol.for("spdpage.widget-revision.state");
const state = (globalThis[stateKey] ??= { secret: randomBytes(32), snapshots: new AsyncLocalStorage() });
const scopeOf = (group, service, index) => JSON.stringify([group, service, String(index ?? -1)]);
const presentation = new Set([
  "fields",
  "hideErrors",
  "highlight",
  "extended",
  "metricHistory",
  "quoteDetails",
  "knowledgeDetails",
]);
const stable = (value) => {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype)
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, stable(value[key])]),
    );
  return value;
};
function revision(widget, group, service, index, mode) {
  const data =
    mode === "connection"
      ? Object.fromEntries(Object.entries(widget).filter(([key]) => !presentation.has(key)))
      : widget;
  return createHmac("sha256", state.secret)
    .update(JSON.stringify([mode, scopeOf(group, service, index), stable(data)]))
    .digest("base64url");
}
export function widgetRevisions(widget, group, service, index) {
  return {
    configurationRevision: revision(widget, group, service, index, "configuration"),
    connectionRevision: revision(widget, group, service, index, "connection"),
  };
}
export function revisionMatches(widget, group, service, index, candidate) {
  // Legacy clients have no revision; a supplied revision must match this exact widget and scope.
  return (
    candidate === undefined ||
    (Boolean(widget) &&
      typeof candidate === "string" &&
      candidate === revision(widget, group, service, index, "configuration"))
  );
}
export function withWidgetSnapshot(widget, group, service, index, work) {
  return state.snapshots.run({ scope: scopeOf(group, service, index), widget }, work);
}
export function widgetSnapshot(group, service, index) {
  const snapshot = state.snapshots.getStore();
  return snapshot?.scope === scopeOf(group, service, index) ? snapshot.widget : undefined;
}
