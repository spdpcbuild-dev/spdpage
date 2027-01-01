// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component from "./component";

describe("widgets/photoprism/component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders placeholders while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });

    const { container } = renderWithProviders(<Component service={{ widget: { type: "photoprism" } }} />, {
      settings: { hideErrors: false },
    });

    expect(container.querySelectorAll(".service-block")).toHaveLength(4);
    expect(screen.getByText("photoprism.albums")).toBeInTheDocument();
    expect(screen.getByText("photoprism.photos")).toBeInTheDocument();
    expect(screen.getByText("photoprism.videos")).toBeInTheDocument();
    expect(screen.getByText("photoprism.people")).toBeInTheDocument();
  });

  it("renders error UI when endpoint errors", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: { message: "nope" } });

    renderWithProviders(<Component service={{ widget: { type: "photoprism" } }} />, {
      settings: { hideErrors: false },
    });

    expect(screen.getAllByText(/widget\.api_error/i).length).toBeGreaterThan(0);
    expect(screen.getByText("nope")).toBeInTheDocument();
  });

  it("renders counts when loaded", () => {
    useWidgetAPI.mockReturnValue({ data: { albums: 1, photos: 2, videos: 3, people: 4 }, error: undefined });

    const { container } = renderWithProviders(<Component service={{ widget: { type: "photoprism" } }} />, {
      settings: { hideErrors: false },
    });

    expectBlockValue(container, "photoprism.albums", 1);
    expectBlockValue(container, "photoprism.photos", 2);
    expectBlockValue(container, "photoprism.videos", 3);
    expectBlockValue(container, "photoprism.people", 4);
  });

  it("shows further counts when they are chosen, and a dash for one that is not known", () => {
    useWidgetAPI.mockReturnValue({ data: { albums: 1, favorites: 9 }, error: undefined });

    const service = { widget: { type: "photoprism", fields: ["favorites", "review"] } };
    const { container } = renderWithProviders(<Component service={service} />, { settings: { hideErrors: false } });

    expect(container.querySelectorAll(".service-block")).toHaveLength(2);
    expectBlockValue(container, "photoprism.favorites", 9);
    expectBlockValue(container, "photoprism.review", "-");
  });
});
