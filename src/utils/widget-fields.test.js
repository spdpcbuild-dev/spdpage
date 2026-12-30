import { describe, expect, it } from "vitest";

import withWidgetFields from "./widget-fields";

describe("utils/widget-fields", () => {
  it("applies defaults without modifying the service", () => {
    const service = { name: "Example", widget: { type: "example" } };

    const normalizedService = withWidgetFields(service, ["one", "two"]);

    expect(normalizedService).toEqual({
      name: "Example",
      widget: { type: "example", fields: ["one", "two"] },
    });
    expect(service).toEqual({ name: "Example", widget: { type: "example" } });
  });

  it("keeps an explicitly empty fields list", () => {
    const service = { widget: { type: "example", fields: [] } };

    expect(withWidgetFields(service, ["one", "two"]).widget.fields).toEqual([]);
  });

  it("copies all configured fields, however many there are", () => {
    const service = { widget: { type: "example", fields: ["one", "two", "three", "four", "five"] } };

    const normalizedService = withWidgetFields(service, ["default"]);

    expect(normalizedService.widget.fields).toEqual(["one", "two", "three", "four", "five"]);
    expect(normalizedService.widget.fields).not.toBe(service.widget.fields);
    expect(service.widget.fields).toHaveLength(5);
  });
});
