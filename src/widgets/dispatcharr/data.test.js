import { expect, it } from "vitest";

import { projectChannels, projectStreams, streamTotals } from "./data";

it("returns only aggregate count for configured channel definitions", () => {
  expect(projectChannels([{ name: "private", url: "http://private" }])).toEqual({ count: 1 });
});
it("projects status without client addresses, titles or raw URLs unless title list explicitly enabled", () => {
  const data = {
    count: 1,
    channels: [
      {
        channel_name: "TITLE",
        stream_name: "OTHER",
        client_count: 1,
        clients: [{ username: "PRIVATE_USER", ip: "PRIVATE_IP" }],
        avg_bitrate_kbps: 1200,
        avg_bitrate: "1.20 Mbps",
        url: "PRIVATE_URL",
      },
    ],
  };
  expect(projectStreams(data, false)).toEqual({ count: 1, clients: 1, bitrate: 1200000 });
  const opted = projectStreams(data, true);
  expect(opted.channels[0].channel_name).toBe("TITLE");
  expect(JSON.stringify(opted)).not.toContain("PRIVATE_");
  expect(streamTotals({ count: 2, channels: [] })).toEqual({ count: 2, clients: null, bitrate: null });
});
