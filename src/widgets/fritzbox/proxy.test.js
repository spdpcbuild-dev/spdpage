import { beforeEach, describe, expect, it, vi } from "vitest";

import createMockRes from "test-utils/create-mock-res";

const { httpProxy, getServiceWidget, xml2json, logger } = vi.hoisted(() => ({
  httpProxy: vi.fn(),
  getServiceWidget: vi.fn(),
  xml2json: vi.fn((xml) => {
    const xmlString = Buffer.isBuffer(xml) ? xml.toString() : xml;
    if (xmlString === "GetStatusInfo") {
      return JSON.stringify({
        elements: [
          {
            elements: [
              {
                elements: [
                  {
                    elements: [
                      { name: "NewConnectionStatus", elements: [{ text: "Connected" }] },
                      { name: "NewUptime", elements: [{ text: "42" }] },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      });
    }
    return JSON.stringify({ elements: [] });
  }),
  logger: { debug: vi.fn() },
}));

vi.mock("xml-js", () => ({
  xml2json,
}));
vi.mock("utils/logger", () => ({
  default: () => logger,
}));
vi.mock("utils/config/service-helpers", () => ({
  default: getServiceWidget,
}));
vi.mock("utils/proxy/http", () => ({
  httpProxy,
}));

import fritzboxProxyHandler, { unsignedReading } from "./proxy";

describe("widgets/fritzbox/proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries the configured fields and returns derived data", async () => {
    getServiceWidget.mockResolvedValue({
      url: "http://fritz.box",
      fields: ["connectionStatus", "uptime"],
    });

    httpProxy.mockResolvedValueOnce([200, "text/xml", Buffer.from("GetStatusInfo")]);

    const req = { query: { group: "g", service: "svc", index: "0" } };
    const res = createMockRes();

    await fritzboxProxyHandler(req, res);

    expect(httpProxy).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBe(200);
    expect(res.body.metricReadings).toEqual({ uptime: 42, maxDown: null, maxUp: null, down: null, up: null, received: null, sent: null });
    expect(res.body).toEqual(
      expect.objectContaining({
        connectionStatus: "Connected",
        uptime: "42",
      }),
    );
  });
});

it("only accepts exact unsigned decimal SOAP readings and retains a reported zero", () => {
  expect(unsignedReading("0")).toBe(0);
  expect(unsignedReading("42")).toBe(42);
  for (const value of ["", " 42", "1,23", "1.5", "1e2", "0 MB", "-1", "9007199254740993", undefined, null, false]) {
    expect(unsignedReading(value)).toBeNull();
  }
});
