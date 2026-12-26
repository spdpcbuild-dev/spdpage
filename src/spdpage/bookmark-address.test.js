// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { copyAddress, privateAddress } from "./bookmark-address";

afterEach(() => vi.restoreAllMocks());
describe("private bookmark addresses", () => {
  it("uses a private comment or a literal IP URL, not a DNS shortcut", () => {
    expect(privateAddress("192.0.2.1:8080", "https://example.test")).toBe("192.0.2.1:8080");
    expect(privateAddress("", "https://192.0.2.1")).toBe("192.0.2.1:443");
    expect(privateAddress("", "https://example.test")).toBe("");
  });
  it("uses the HTTP clipboard fallback and removes its temporary field", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    Object.defineProperty(document, "execCommand", { configurable: true, value: vi.fn(() => true) });
    expect(await copyAddress("192.0.2.1:8080")).toBe(true);
    expect(document.execCommand).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull();
  });
});
