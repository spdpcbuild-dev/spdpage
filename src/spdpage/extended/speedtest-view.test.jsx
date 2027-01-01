// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LanguageContext } from "../text";

import SpeedtestHistory from "./speedtest-view";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "en" } }) }));
vi.mock("./use-extended", () => ({
  useExtended: () => ({
    results: [
      {
        id: 5314,
        status: "completed",
        name: "Wnet",
        serverId: 37698,
        download: 931750000,
        upload: 308830000,
        ping: 4,
        loss: 2.13,
      },
      { id: 5313, status: "failed", name: null, serverId: null, download: null, upload: null, ping: null, loss: null },
    ],
  }),
  Problem: () => null,
}));

describe("Speedtest read-only history view", () => {
  it("renders localized measurements with a configured upper bound", () => {
    const { container } = render(
      <LanguageContext.Provider value="pl">
        <SpeedtestHistory widget={{ type: "speedtest", version: 2, showCount: 1 }} />
      </LanguageContext.Provider>,
    );
    expect(screen.getByText("Ostatnie pomiary")).toBeTruthy();
    expect(screen.getByText("Ukończony")).toBeTruthy();
    expect(screen.getByText("Serwer: Wnet (#37698)")).toBeTruthy();
    expect(screen.getByText("931,75 Mbit/s")).toBeTruthy();
    expect(screen.getByText("308,83 Mbit/s")).toBeTruthy();
    expect(screen.getByText("4 ms")).toBeTruthy();
    expect(screen.getByText("2,13 %")).toBeTruthy();
    expect(screen.queryByText("#5313")).toBeNull();
    expect(container.querySelectorAll("li")).toHaveLength(1);
  });

  it("shows failed results and dashes for missing data rather than zeros", () => {
    render(<SpeedtestHistory widget={{ type: "speedtest", version: 2, showCount: 2 }} />);
    expect(screen.getByText("Recent measurements")).toBeTruthy();
    expect(screen.getByText("Failed")).toBeTruthy();
    expect(screen.getAllByText("—")).toHaveLength(4);
  });

  it("explains the required version without removing the existing compact widget", () => {
    render(<SpeedtestHistory widget={{ type: "speedtest", version: 1 }} />);
    expect(screen.getByText(/History requires widget version 2/)).toBeTruthy();
    expect(screen.queryByText("#5314")).toBeNull();
  });
});
