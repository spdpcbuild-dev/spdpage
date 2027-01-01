import { expect, it } from "vitest";

import { count, feedCounts, paperlessCounts, watchCounts } from "./knowledge-data";
import { knowledgeChange, knowledgeFields, knowledgeLabel, knowledgeSelected } from "./knowledge-settings";
import { metricFields } from "./metric-history";

it("Paperless returns only safe counters, groups MIME types, keeps real zero and omits unavailable types", () => {
  const data = {
    documents_total: 5,
    documents_inbox: null,
    tag_count: 0,
    inbox_tag: 123,
    current_asn: 456,
    document_file_type_counts: [
      { mime_type: "application/pdf", mime_type_count: 2 },
      { mime_type: "image/png", mime_type_count: 1 },
      { mime_type: "text/plain", mime_type_count: 1 },
      { mime_type: "application/private", mime_type_count: 1 },
    ],
    title: "private",
  };
  const actual = paperlessCounts(Buffer.from(JSON.stringify(data)));
  expect(actual).toMatchObject({
    documents_total: 5,
    documents_inbox: null,
    tag_count: 0,
    pdf: 2,
    image: 1,
    text: 1,
    other: 1,
  });
  expect(JSON.stringify(actual)).not.toMatch(/inbox_tag|current_asn|private|application\//);
  expect(
    paperlessCounts({ documents_total: 2, document_file_type_counts: [{ mime_type: "text/plain" }] }),
  ).not.toHaveProperty("text");
});
it("changedetection calculates separate real watch outcomes without raw URLs/titles/errors", () => {
  const value = watchCounts({
    a: {
      last_changed: 10,
      last_checked: 10,
      viewed: false,
      paused: false,
      notification_muted: false,
      last_error: "private error",
      url: "https://private",
    },
    b: { last_changed: 0, last_checked: 0, viewed: true, paused: true, notification_muted: true, last_error: null },
  });
  expect(value).toEqual({
    totalObserved: 2,
    diffsDetected: 1,
    active: 1,
    paused: 1,
    errors: 1,
    muted: 1,
    neverChecked: 1,
  });
  expect(JSON.stringify(value)).not.toMatch(/private|https/);
  expect(watchCounts({ a: { last_changed: 0, viewed: false } })).toMatchObject({
    totalObserved: 1,
    diffsDetected: 0,
    paused: null,
    active: null,
    errors: null,
  });
  expect(watchCounts({})).toMatchObject({ totalObserved: 0, diffsDetected: 0, active: 0, errors: 0 });
});
it("miniflux unions only feeds reporting actual counters; returns no feed identifiers", () => {
  const value = feedCounts({ reads: { 1234: 4, 3456: 2 }, unreads: { 1234: 1, 5678: 5 } });
  expect(value).toEqual({ read: 6, unread: 6, unreadFeeds: 2, reportingFeeds: 3 });
  expect(JSON.stringify(value)).not.toMatch(/1234|3456|5678/);
  expect(feedCounts({ reads: { x: 1 }, unreads: { x: "0" } })).toMatchObject({
    read: 1,
    unread: null,
    unreadFeeds: null,
    reportingFeeds: null,
  });
});
it("never guesses missing or invalid count, never offers Homebox monetary data", () => {
  for (const bad of [null, undefined, -1, Infinity, false, "6", NaN, 1.5]) expect(count(bad)).toBeNull();
  expect(count(0)).toBe(0);
  expect(Object.keys(metricFields.homebox)).not.toContain("homebox.totalValue");
});
it("keeps all additional controls independently configurable with six locales", () => {
  for (const [type, keys] of Object.entries(knowledgeFields)) {
    expect(knowledgeSelected(type, "none")).toEqual([]);
    expect(knowledgeChange(type, "none", keys[0], true)).toBe(keys[0]);
    for (const key of ["heading", ...keys])
      for (const language of ["en", "pl", "de", "es", "fr", "it"]) expect(knowledgeLabel(key, language)).not.toBe(key);
  }
});
