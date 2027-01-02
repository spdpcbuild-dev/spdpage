// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import CoinMarketCap from "widgets/coinmarketcap/component";
import Stocks from "widgets/stocks/component";

import { renderWithProviders } from "test-utils/render-with-providers";

import { LanguageContext } from "../text";

import { hasExtended, hasSpecializedExtended, isExtended } from "./kinds";
import QuoteDetails from "./quote-details";
import { quoteChange, quoteFields, quoteLabel, quoteSelected, quoteValue } from "./quote-settings";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
vi.mock("components/services/dropdown", () => ({ default: ({ value }) => <button type="button">{value}</button> }));

afterEach(() => vi.clearAllMocks());

it("opts into the native preview and editor without enabling detail mode by default", () => {
  for (const type of ["coinmarketcap", "stocks"]) {
    expect(hasExtended(type)).toBe(true);
    expect(hasSpecializedExtended(type)).toBe(false);
    expect(isExtended({ type })).toBe(false);
  }
  expect(quoteSelected("stocks", "high,unknown,change")).toEqual(["high", "change"]);
  expect(quoteChange("stocks", "high", "high", false)).toBe("none");
  expect(quoteSelected("stocks", "none")).toEqual([]);
  expect(quoteSelected("customapi", "high")).toEqual([]);
});

it.each(["en", "pl", "de", "es", "fr", "it"])("has complete quote labels in %s", (language) => {
  for (const id of ["heading", "hint", ...Object.keys(quoteFields.coinmarketcap), ...Object.keys(quoteFields.stocks)]) {
    expect(quoteLabel(id, language)).not.toBe(id);
    expect(quoteLabel(id, language).length).toBeGreaterThan(1);
  }
});

it("uses the current CMC quote for all selected windows without extra requests", () => {
  useWidgetAPI.mockReturnValue({
    data: {
      data: {
        BTC: {
          id: 1,
          name: "Bitcoin",
          quote: {
            USD: {
              price: 25000,
              percent_change_1h: null,
              percent_change_24h: -2.5,
              percent_change_7d: 0,
              percent_change_30d: 5.2,
            },
          },
        },
      },
    },
  });
  const widget = { type: "coinmarketcap", symbols: ["BTC"], currency: "USD", extended: true, quoteDetails: "day,week" };
  const { container } = renderWithProviders(<CoinMarketCap service={{ widget }} />);
  expect(screen.getByText("Bitcoin")).toBeInTheDocument();
  expect(container.querySelector('[data-quote-field="day"] dd')).toHaveTextContent("-2.50%");
  expect(container.querySelector('[data-quote-field="week"] dd')).toHaveTextContent("0.00%");
  expect(container.querySelector('[data-quote-field="month"]')).toBeNull();
  expect(useWidgetAPI).toHaveBeenCalledTimes(1);
  expect(useWidgetAPI.mock.calls[0].slice(1)).toEqual([
    "v1/cryptocurrency/quotes/latest",
    { convert: "USD", symbol: "BTC" },
  ]);
});

it("uses only the existing Finnhub watchlist quote, not new OHLC queries", () => {
  useWidgetAPI.mockReturnValue({ data: { c: 100, dp: 0, o: 97, h: 101, l: 96, pc: 99, d: 0 } });
  const widget = { type: "stocks", watchlist: ["AAPL"], extended: true, quoteDetails: "open,high,change" };
  const { container } = renderWithProviders(<Stocks service={{ widget }} />);
  expect(screen.getByText("AAPL")).toBeInTheDocument();
  expect(container.querySelector('[data-quote-field="open"] dd')).toHaveTextContent("$97.00");
  expect(container.querySelector('[data-quote-field="high"] dd')).toHaveTextContent("$101.00");
  expect(container.querySelector('[data-quote-field="change"] dd')).toHaveTextContent("$0.00");
  expect(container.querySelector('[data-quote-field="previous"]')).toBeNull();
  expect(useWidgetAPI).toHaveBeenCalledTimes(1);
  expect(useWidgetAPI.mock.calls[0].slice(1)).toEqual(["quote", { symbol: "AAPL" }]);
});

it("does not invent missing or placeholder values and uses Polish quote labels", () => {
  const { container } = renderWithProviders(
    <LanguageContext.Provider value="pl">
      <QuoteDetails
        widget={{ type: "stocks", extended: true, quoteDetails: "open,high,change" }}
        data={{ o: 0, h: "123", d: 0 }}
      />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Otwarcie dnia")).toBeInTheDocument();
  expect(container.querySelector('[data-quote-field="open"] dd')).toHaveTextContent("—");
  expect(container.querySelector('[data-quote-field="high"] dd')).toHaveTextContent("—");
  expect(container.querySelector('[data-quote-field="change"] dd')).not.toHaveTextContent("—");
  expect(quoteValue("coinmarketcap", "day", { percent_change_24h: 0 })).toBe(0);
});

it("does not show extended details in compact mode or when all switches are off", () => {
  const { container, rerender } = renderWithProviders(
    <QuoteDetails widget={{ type: "stocks", extended: false }} data={{ o: 1 }} />,
  );
  expect(container.querySelector("[data-quote-details]")).toBeNull();
  rerender(<QuoteDetails widget={{ type: "stocks", extended: true, quoteDetails: "none" }} data={{ o: 1 }} />);
  expect(container.querySelector("[data-quote-details]")).toBeNull();
});
