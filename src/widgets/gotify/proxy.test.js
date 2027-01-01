import { expect, it, vi } from "vitest";

import handler from "./proxy";

const { getServiceWidget, readGotify } = vi.hoisted(() => ({ getServiceWidget: vi.fn(), readGotify: vi.fn() }));
vi.mock("utils/config/service-helpers", () => ({ default: getServiceWidget }));
vi.mock("./read", () => ({ readGotify }));
it("compact Gotify proxy only sends a count, not the underlying provider record", async () => {
  getServiceWidget.mockResolvedValue({ type: "gotify", key: "PRIVATE" });
  readGotify.mockResolvedValue({ count: 2, priorities: [{ priority: 0, count: 2 }], message: "PRIVATE" });
  const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  await handler({ query: { group: "g", service: "s", endpoint: "message", index: 0 } }, response);
  expect(response.status).toHaveBeenCalledWith(200);
  expect(response.json).toHaveBeenCalledWith({ count: 2 });
});
