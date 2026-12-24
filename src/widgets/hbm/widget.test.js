import { describe, expect, it } from "vitest";

import { expectWidgetConfigShape } from "test-utils/widget-config";

import widget from "./widget";

describe("hbm widget config", () => {
  it("reads the totals with an API key", () => {
    expectWidgetConfigShape(widget);
    expect(widget.api).toBe("{url}/api/{endpoint}");
    expect(widget.mappings.summary.endpoint).toBe("widget/homepage");
  });
});
