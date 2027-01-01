// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { LanguageContext } from "../text";

import MediaExtra from "./media-extra-view";

vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ i18n: { language: "pl" }, t: (name, data) => (data ? String(data.value) : name) }),
}));
vi.mock("./use-extended", () => ({
  useExtended: () => ({
    sections: [
      {
        title: "ext_readingGamePlatforms",
        metrics: [],
        rows: [
          {
            id: 0,
            name: null,
            nameKey: "ext_readingPlatformNumber",
            number: 1,
            metrics: [{ name: "ext_readingGameCount", value: 15, format: "number" }],
          },
          {
            id: 1,
            name: null,
            nameKey: "ext_readingPlatformNumber",
            number: 2,
            metrics: [{ name: "ext_readingGameCount", value: 5, format: "number" }],
          },
        ],
      },
      { title: "ext_readingScanner", metrics: [{ name: "ext_readingScanner", value: true, format: "scanState" }] },
    ],
  }),
  Problem: () => null,
}));
it("shows anonymized, localized platform rows and respects the selected count", () => {
  render(
    <LanguageContext.Provider value="pl">
      <MediaExtra widget={{ type: "romm", showCount: 1 }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Platforma #1")).toBeTruthy();
  expect(screen.getByText("Gry")).toBeTruthy();
  expect(screen.getByText("15")).toBeTruthy();
  expect(screen.queryByText("Platforma #2")).toBeNull();
});
it("renders documented scanner boolean with localized status", () => {
  render(
    <LanguageContext.Provider value="pl">
      <MediaExtra widget={{ type: "navidrome" }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Skanowanie")).toBeTruthy();
});
