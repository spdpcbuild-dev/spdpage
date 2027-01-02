// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import Changedetection from "widgets/changedetectionio/component";
import FreshRSS from "widgets/freshrss/component";
import Homebox from "widgets/homebox/component";
import Mealie from "widgets/mealie/component";
import Miniflux from "widgets/miniflux/component";
import Paperless from "widgets/paperlessngx/component";
import PlantIt from "widgets/plantit/component";

import { renderWithProviders } from "test-utils/render-with-providers";

import { LanguageContext } from "../text";
import KnowledgeDetails from "./knowledge-view";
import { MetricHistoryProvider, useMetricHistory } from "./metric-context";
import { metricFields } from "./metric-history";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
function Probe() {
  const { history } = useMetricHistory();
  return (
    <output data-testid="observed">
      {JSON.stringify(Object.fromEntries(Object.entries(history).map(([id, samples]) => [id, samples.at(-1)?.value])))}
    </output>
  );
}
function inspect(type, Component, data) {
  useWidgetAPI.mockReturnValue({ data, error: undefined });
  const widget = { type, metricHistory: Object.keys(metricFields[type]).join(",") };
  renderWithProviders(
    <MetricHistoryProvider widget={widget}>
      <Component service={{ widget }} />
      <Probe />
    </MetricHistoryProvider>,
    { settings: { hideErrors: true } },
  );
  return JSON.parse(screen.getByTestId("observed").textContent);
}
it("Homebox observes items and warranty counts even if hidden, never monetary value", () => {
  expect(
    inspect("homebox", Homebox, {
      items: 5,
      totalWithWarranty: 0,
      locations: 2,
      labels: 3,
      users: 1,
      totalValue: 100,
      currencyCode: "PLN",
    }),
  ).toEqual({
    "homebox.items": 5,
    "homebox.totalWithWarranty": 0,
    "homebox.locations": 2,
    "homebox.labels": 3,
    "homebox.users": 1,
  });
});
it("Mealie charts actual counts including zero; omits missing household metrics", () => {
  expect(inspect("mealie", Mealie, { totalRecipes: 3, totalCategories: 0, totalTags: -1 })).toEqual({
    "mealie.recipes": 3,
    "mealie.categories": 0,
  });
});
it("Paperless charts only actual total and inbox", () => {
  expect(inspect("paperlessngx", Paperless, { documents_total: 11, documents_inbox: null })).toEqual({
    "paperlessngx.total": 11,
  });
});
it("PlantIt charts plant, event, photo and species counts", () => {
  expect(
    inspect("plantit", PlantIt, { diaryEntryCount: 1, plantCount: 2, imageCount: 3, botanicalInfoCount: 4 }),
  ).toEqual({ "plantit.events": 1, "plantit.plants": 2, "plantit.photos": 3, "plantit.species": 4 });
});
it("Changedetection charts sanitized totals", () => {
  expect(inspect("changedetectionio", Changedetection, { diffsDetected: 0, totalObserved: 4 })).toEqual({
    "changedetectionio.diffsDetected": 0,
    "changedetectionio.totalObserved": 4,
  });
});
it("FreshRSS charts actual unread and subscription counts, no names", () => {
  expect(inspect("freshrss", FreshRSS, { unread: 0, subscriptions: 2 })).toEqual({
    "freshrss.unread": 0,
    "freshrss.subscriptions": 2,
  });
});
it("Miniflux charts read and unread observed separately", () => {
  expect(inspect("miniflux", Miniflux, { unread: 4, read: 7 })).toEqual({ "miniflux.unread": 4, "miniflux.read": 7 });
});
it("shows only selected aggregate blocks with native centered values and localized labels", () => {
  useWidgetAPI.mockReturnValue({ data: { pdf: 2, image: 0, tag_count: 3, private: "secret" } });
  renderWithProviders(
    <LanguageContext.Provider value="pl">
      <KnowledgeDetails widget={{ type: "paperlessngx", knowledgeDetails: "pdf,image" }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Dokumenty PDF")).toBeTruthy();
  expect(screen.getByText("Dokumenty graficzne")).toBeTruthy();
  expect(screen.queryByText("Tagi")).toBeNull();
  expect(screen.queryByText("secret")).toBeNull();
});
it("no network request for disabled additional counters", () => {
  useWidgetAPI.mockReset();
  useWidgetAPI.mockReturnValue({});
  renderWithProviders(<KnowledgeDetails widget={{ type: "miniflux", knowledgeDetails: "none" }} />);
  expect(useWidgetAPI).toHaveBeenCalledWith(expect.objectContaining({ type: "miniflux" }), "");
});
