import { expect, it } from "vitest";
import { missingFromStatistics } from "./missing-statistics";
it.each([
  ["episodeCount", "episodeFileCount"],
  ["trackCount", "trackFileCount"],
])("counts monitored missing content from %s and %s", (countKey, fileKey) => {
  const item = (count, files, monitored = true) => ({ monitored, statistics: { [countKey]: count, [fileKey]: files } });
  expect(missingFromStatistics([item(20, 12), item(3, 0), item(14, 0, false), item(2, 3)], countKey, fileKey)).toBe(11);
  expect(missingFromStatistics([], countKey, fileKey)).toBe(0);
  expect(missingFromStatistics([{}], countKey, fileKey)).toBeNull();
});
