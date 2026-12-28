import { describe, expect, it } from "vitest";

import { windowsShortcut } from "./family-shortcut";

describe("household desktop shortcut installer", () => {
  it.each([
    ["https://dashboard.example.test", "https://dashboard.example.test/family-one"],
    ["http://192.0.2.10:2233", "http://192.0.2.10:2233/family-one"],
    ["http://[2001:db8::1]:2233", "http://[2001:db8::1]:2233/family-one"],
  ])("includes the correct address from %s", (origin, link) => {
    const script = windowsShortcut(origin, "family-one");
    expect(script).toContain(`set "SPD_URL=${link}"\r\n`);
    expect(script).toContain('set "SPD_SLUG=family-one"');
    expect(script).toContain("DesktopDirectory");
    expect(script).toContain("[IO.FileMode]::CreateNew");
    expect(script).toContain("Shortcut already exists:");
    expect(script).toContain("A different file already exists:");
    expect(script).not.toContain("ExecutionPolicy");
    expect(script).not.toContain("RunAs");
  });

  it.each([
    ["https://example.test", "a;evil"],
    ["https://example.test", "../other"],
    ["https://example.test", "x&whoami"],
    ["https://a&evil.example", "safe"],
    ["https://user:pass@example.test", "safe"],
    ["javascript:alert(1)", "safe"],
    ["https://example.test/path", "safe"],
  ])("rejects unsafe script values (%s, %s)", (origin, slug) => {
    expect(() => windowsShortcut(origin, slug)).toThrow();
  });

  it("generates the same script and desktop filename every time", () => {
    expect(windowsShortcut("http://dashboard.test:3000", "x")).toBe(windowsShortcut("http://dashboard.test:3000", "x"));
    expect(windowsShortcut("http://dashboard.test:3000", "x")).toContain("SPDpage - ' + $env:SPD_SLUG + '.url");
  });
});
