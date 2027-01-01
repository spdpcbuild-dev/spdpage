// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LanguageContext } from "../text";

import MediaExtra from "./media-extra-view";

vi.mock("next-i18next/pages", () => ({
  useTranslation: () => ({ i18n: { language: "en" }, t: (name, data) => (data ? String(data.value) : name) }),
}));
vi.mock("./use-extended", () => ({
  useExtended: () => ({
    sections: [
      {
        title: "ext_mediaIndexers",
        rows: [
          {
            id: 1,
            name: "First indexer",
            metrics: [
              { name: "ext_mediaResponse", value: 250, format: "ms" },
              { name: "prowlarr.numberOfGrabs", value: null, format: "number" },
            ],
          },
          { id: 2, name: "Second indexer" },
        ],
      },
    ],
  }),
  Problem: () => null,
}));

describe("media extension presentation", () => {
  it("uses localized labels, limits rows and omits unavailable measurements", () => {
    render(
      <LanguageContext.Provider value="pl">
        <MediaExtra widget={{ type: "prowlarr", showCount: 1 }} />
      </LanguageContext.Provider>,
    );
    expect(screen.getByText("Szczegóły indeksatorów")).toBeTruthy();
    expect(screen.getByText("First indexer")).toBeTruthy();
    expect(screen.getByText("Czas odpowiedzi")).toBeTruthy();
    expect(screen.getByText("250 ms")).toBeTruthy();
    expect(screen.queryByText("Second indexer")).toBeNull();
    expect(screen.queryByText("prowlarr.numberOfGrabs")).toBeNull();
  });
  it("uses independent visibility settings and an all-hidden selection", () => {
    const { rerender } = render(<MediaExtra widget={{ type: "prowlarr", mediaDetails: "ext_mediaIndexers" }} />);
    expect(screen.getByText("Indexer details")).toBeTruthy();
    expect(screen.queryByText(/250 ms/)).toBeNull();
    rerender(<MediaExtra widget={{ type: "prowlarr", mediaDetails: "none" }} />);
    expect(screen.queryByText("Indexer details")).toBeNull();
  });
});
