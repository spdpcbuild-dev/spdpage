import { describe, expect, it } from "vitest";

import { isStuck, reasonOf, stuckAttention } from "./stuck";

const waiting = {
  status: "warning",
  trackedDownloadState: "downloading",
  trackedDownloadStatus: "ok",
  errorMessage: "The download is stalled with no connections",
};

describe("downloads that need a look", () => {
  it("leaves a torrent without connections alone, also in Polish", () => {
    expect(isStuck(waiting)).toBe(false);
    expect(isStuck({ ...waiting, errorMessage: "Pobieranie utknęło bez połączeń" })).toBe(false);
    expect(stuckAttention([waiting])).toBe(false);
    expect(stuckAttention(undefined)).toBe(false);
  });

  it("still reports real problems", () => {
    expect(isStuck({ ...waiting, errorMessage: "qBittorrent is reporting missing files" })).toBe(true);
    expect(isStuck({ ...waiting, errorMessage: undefined })).toBe(true);
    expect(isStuck({ ...waiting, trackedDownloadStatus: "warning" })).toBe(true);
    expect(isStuck({ status: "completed", trackedDownloadState: "importBlocked" })).toBe(true);
    expect(isStuck({ status: "downloadClientUnavailable" })).toBe(true);
  });

  it("says which download it is and why", () => {
    const blocked = { status: "completed", trackedDownloadState: "importBlocked", release: "A", reason: "No files" };
    const words = { about: "downloads", text: "attentionStuck" };
    expect(stuckAttention([waiting, blocked, blocked])).toEqual({ ...words, value: "A: No files" });
    expect(stuckAttention([blocked, { ...blocked, release: "B" }])).toEqual({ ...words, value: "A: No files (+1)" });
    expect(stuckAttention([{ status: "failed" }])).toEqual(words);
  });

  it("takes the reason of the application before that of the torrent client", () => {
    expect(reasonOf({ statusMessages: [{ messages: [] }, { messages: ["No files"] }], errorMessage: "x" })).toBe(
      "No files",
    );
    expect(reasonOf({ statusMessages: [], errorMessage: "x" })).toBe("x");
    expect(reasonOf({})).toBeUndefined();
  });
});
