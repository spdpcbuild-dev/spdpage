import { describe, expect, it } from "vitest";

import { expectWidgetConfigShape } from "test-utils/widget-config";

import widget from "./widget";

describe("mastodon widget config", () => {
  it("exports a valid widget config", () => {
    expectWidgetConfigShape(widget);
  });
  it("only sends existing public counts and discards instance contact data", () => {
    const raw = Buffer.from(
      JSON.stringify({
        stats: { user_count: 7, status_count: 12, domain_count: 0, private: "PRIVATE" },
        contact_account: { username: "PRIVATE_USERNAME" },
        email: "private@example.test",
        description: "PRIVATE_CONTENT",
      }),
    );
    expect(widget.mappings.instance.map(raw)).toEqual({ stats: { user_count: 7, status_count: 12, domain_count: 0 } });
  });
});
