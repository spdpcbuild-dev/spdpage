import { describe, expect, it } from "vitest";

import { privateFields } from "./discovery-private";

describe("public discovery data", () => {
  it("removes private comments and internal ownership markers without mutating config", () => {
    const source = {
      name: "Example",
      href: "https://example.test",
      description: "Public",
      comment: "192.0.2.1:8080",
      spdpageDiscoveryId: "id",
      spdpageAutoComment: "192.0.2.1:8080",
      spdpageCommentOverride: true,
    };
    expect(privateFields(source)).toEqual({ name: "Example", href: "https://example.test", description: "Public" });
    expect(source.comment).toBe("192.0.2.1:8080");
  });
});
