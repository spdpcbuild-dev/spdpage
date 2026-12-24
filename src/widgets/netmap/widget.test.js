import { describe, expect, it } from "vitest";

import { expectWidgetConfigShape } from "test-utils/widget-config";

import widget from "./widget";

describe("netmap widget config", () => {
  it("reads the summary with an API key", () => {
    expectWidgetConfigShape(widget);
    expect(widget.api).toBe("{url}/api/v1/{endpoint}");
    expect(widget.mappings.summary.endpoint).toBe("monitoring/summary");
  });
});
