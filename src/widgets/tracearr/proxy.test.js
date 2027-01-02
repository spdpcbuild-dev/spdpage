import { beforeEach, describe, expect, it, vi } from "vitest";

import createMockRes from "test-utils/create-mock-res";

const { getServiceWidget, httpProxy } = vi.hoisted(() => ({ getServiceWidget: vi.fn(), httpProxy: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));
vi.mock("utils/proxy/http", () => ({ httpProxy }));

import { reportedBitrate, tracearrProjection } from "./data";
import proxy from "./proxy";

describe("Tracearr aggregate-only extension privacy", () => {
  beforeEach(() => vi.clearAllMocks());
  const fixture = {
    summary: {
      total: 1,
      transcodes: 0,
      directPlays: 1,
      totalBitrate: "1.2 Mbps",
      byServer: [{ serverName: "PRIVATE_SERVER" }],
    },
    data: [
      {
        id: "private",
        mediaTitle: "TITLE",
        username: "PRIVATE_USER",
        ipAddress: "PRIVATE_IP",
        posterUrl: "PRIVATE_URL",
        mediaType: "movie",
        durationMs: 1000,
        progressMs: 10,
      },
    ],
  };
  const raw = Buffer.from(JSON.stringify(fixture));
  it("requests only aggregate summary by default in extended mode with the existing key", async () => {
    getServiceWidget.mockResolvedValue({ type: "tracearr", url: "http://tracearr", key: "token", extended: true });
    httpProxy.mockResolvedValue([200, "application/json", raw]);
    const req = { query: { group: "g", service: "s", index: "0", endpoint: "streams" } };
    const res = createMockRes();
    await proxy(req, res);
    expect(httpProxy.mock.calls[0][0].toString()).toBe("http://tracearr/api/v1/public/streams?summary=true");
    expect(httpProxy.mock.calls[0][1]).toMatchObject({ method: "GET", headers: { Authorization: "Bearer token" } });
    expect(res.body).toEqual({ summary: { total: 1, transcodes: 0, directPlays: 1, totalBitrate: "1.2 Mbps" } });
  });
  it("explicit details preserve only compact fields and usernames require their additional switch", () => {
    const result = tracearrProjection(raw, { view: "both" });
    expect(result.data[0].mediaTitle).toBe("TITLE");
    expect(JSON.stringify(result)).not.toContain("PRIVATE_");
    expect(tracearrProjection(raw, { view: "details", enableUser: true }).data[0].username).toBe("PRIVATE_USER");
    expect(reportedBitrate("2.5 Mbps")).toBe(2500000);
    expect(reportedBitrate("800 kbps")).toBe(800000);
    expect(reportedBitrate("—")).toBeNull();
    expect(reportedBitrate("PRIVATE_URL")).toBeNull();
  });
});
