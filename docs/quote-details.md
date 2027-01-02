**English** | [Polski](quote-details.pl.md)

# Optional quote details and existing list views

The CoinMarketCap and Stocks widgets can optionally show additional values for the same configured symbols or watchlist, without additional API calls. Their standard views are unchanged for valid quotes. Use the existing widget editor's **View** selector, then select the extra fields independently and save. These fields are display-only and do not provide trade, portfolio, recommendation, candle or historical-data functionality.

- **CoinMarketCap:** the current quote response already includes percentage changes for 1 hour, 24 hours, 7 days and 30 days, as used in the existing interval dropdown. Extended mode shows the selected windows together. Missing percentages remain unavailable; an asset with an unavailable compact interval can be visible in extended mode if a selected alternate interval is reported.
- **Stocks:** the existing [Finnhub Quote API](https://finnhub.io/docs/api#quote) returns the day's open, high, low, previous close and absolute daily change. These reported values can be selected independently. Prices follow the existing widget's USD convention for US stocks. Missing or zero-placeholder prices are unavailable, whereas an actual zero daily change remains valid. No additional queries, speculative data, or buy/sell indicators are introduced.

For example, the following properties belong under an already configured widget in `services.yaml`:

```yaml
# CoinMarketCap
extended: true
quoteDetails: day,week,month
```

```yaml
# Stocks
extended: true
quoteDetails: open,high,low,previous,change
```

Use `quoteDetails: none` for no additional fields. Standard view is the default even when detail preferences exist.

## Calendar and Feed

Calendar already provides monthly and agenda views, with the configured integration events and date range. An additional duplicate agenda would not give the user meaningful new information and could duplicate private events. No additional calendar sources, wider range or event metadata are requested.

Feed already provides a list or grid, configurable item limit and image visibility. Its proxy returns only the configured bounded feed items. A duplicate expanded list would not provide additional data, and fetching complete articles or extending the feed scope is not justified. No expanded mode is added for these two widgets.

Validation uses public API contracts and deterministic fixtures; authenticated live quote services and private calendar/feed integrations have not been independently tested.
