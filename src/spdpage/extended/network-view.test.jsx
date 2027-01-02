// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import NetworkDetails from "./network-view";
import { useExtended } from "./use-extended";

vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ t: (key, options) => options?.value ?? key, i18n: { language: "en" } }),
}));
vi.mock("./use-extended", () => ({
  useExtended: vi.fn(),
  Problem: () => <span>Unavailable</span>,
}));

describe("network extended layout", () => {
  it("shows a real zero and omits disabled sections", () => {
    useExtended.mockReturnValue({
      upstreams: [{ id: 0, requests: 0, fails: 2 }],
    });
    render(<NetworkDetails widget={{ type: "caddy" }} />);
    expect(screen.getByText("Reverse proxy backends")).toBeTruthy();
    expect(screen.getByText("Active requests: 0 · Remembered failures: 2")).toBeTruthy();
    expect(screen.queryByText("System resources")).toBeNull();
  });
  it("distinguishes a failed section from a successful zero", () => {
    useExtended.mockReturnValue({
      resources: null,
      interfaces: [{ name: "eth0", running: true, rx: 0, tx: 100 }],
    });
    render(<NetworkDetails widget={{ type: "mikrotik" }} />);
    expect(screen.getByText("Unavailable")).toBeTruthy();
    expect(screen.getByText("eth0")).toBeTruthy();
    expect(screen.getByText("↓ 0 ↑ 100")).toBeTruthy();
  });
});
