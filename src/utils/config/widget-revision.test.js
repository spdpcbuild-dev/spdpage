import { expect, it } from "vitest";

import { revisionMatches, widgetRevisions, widgetSnapshot, withWidgetSnapshot } from "./widget-revision";

const original = {
  type: "homebox",
  url: "https://private.example",
  key: "old-secret",
  username: "account-a",
  fields: ["items"],
  metricHistory: "homebox.items",
};
const scope = ["G", "S", 0];
it("issues stable opaque revisions scoped to one configured widget; changing accounts changes both", () => {
  const first = widgetRevisions(original, ...scope);
  expect(first).toEqual(widgetRevisions({ ...original }, "G", "S", "0"));
  expect(first).toEqual(widgetRevisions(Object.fromEntries(Object.entries(original).reverse()), ...scope));
  expect(JSON.stringify(first)).not.toMatch(/private\.example|old-secret|account-a/);
  expect(revisionMatches(original, ...scope, first.configurationRevision)).toBe(true);
  expect(revisionMatches(original, "G", "other", 0, first.configurationRevision)).toBe(false);
  expect(revisionMatches(original, "G", "S", 1, first.configurationRevision)).toBe(false);
  expect(revisionMatches(original, ...scope, [first.configurationRevision])).toBe(false);
  expect(revisionMatches(original, ...scope, undefined)).toBe(true);
  for (const change of [
    { url: "https://other.example" },
    { key: "new-secret" },
    { username: "account-b" },
    { password: "new-password" },
    { vehicleID: 2 },
  ]) {
    const next = { ...original, ...change };
    const changed = widgetRevisions(next, ...scope);
    expect(changed.configurationRevision).not.toBe(first.configurationRevision);
    expect(changed.connectionRevision).not.toBe(first.connectionRevision);
    expect(revisionMatches(next, ...scope, first.configurationRevision)).toBe(false);
  }
  const chartOnly = widgetRevisions({ ...original, metricHistory: "none" }, ...scope);
  expect(chartOnly.connectionRevision).toBe(first.connectionRevision);
  expect(chartOnly.configurationRevision).not.toBe(first.configurationRevision);
});
it("keeps asynchronous proxy snapshots request-local and cannot reuse them for another scope", async () => {
  const other = { ...original, username: "account-b" };
  await Promise.all(
    [original, other].map((widget) =>
      withWidgetSnapshot(widget, ...scope, async () => {
        await Promise.resolve();
        expect(widgetSnapshot(...scope)).toBe(widget);
        expect(widgetSnapshot("G", "S", 1)).toBeUndefined();
      }),
    ),
  );
  expect(widgetSnapshot(...scope)).toBeUndefined();
});
