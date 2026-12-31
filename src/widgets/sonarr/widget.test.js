import { describe, expect, it } from "vitest";

import { expectWidgetConfigShape } from "test-utils/widget-config";

import widget from "./widget";

describe("sonarr widget config", () => {
  it("exports a valid widget config", () => {
    expectWidgetConfigShape(widget);
  });

  it("keeps why a download needs a look", () => {
    const [entry] = widget.mappings["queue/details"].map(
      Buffer.from(
        JSON.stringify([
          {
            episodeId: 1,
            title: "Release",
            status: "completed",
            trackedDownloadStatus: "warning",
            statusMessages: [{ title: "file.mkv", messages: ["No files found are eligible for import"] }],
          },
        ]),
      ),
    );
    expect(entry).toMatchObject({ release: "Release", reason: "No files found are eligible for import" });
  });

  it("sorts active downloads ahead of queued downloads", () => {
    const queue = widget.mappings["queue/details"].map(
      Buffer.from(
        JSON.stringify([
          {
            episodeId: 1,
            status: "queued",
            trackedDownloadState: "downloading",
            size: 0,
            sizeleft: 0,
          },
          {
            episodeId: 2,
            status: "downloading",
            trackedDownloadState: "downloading",
            size: 100,
            sizeleft: 50,
          },
        ]),
      ),
    );

    expect(queue.map((entry) => entry.episodeId)).toEqual([2, 1]);
  });
});
