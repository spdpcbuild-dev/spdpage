**English** | [Polski](household-private-details.pl.md) · [All added widgets](README.md)

# Private household, subscription and health widgets

Extended mode uses the shared widget mode dropdown and Save, with the additional chart switches below. These charts use only the already configured, read-only compact-widget responses. They do not retrieve historical contents, perform financial calculations, or offer any financial, health or vehicle-control actions.

| Widget | Optional existing readings | Default extended behavior |
|---|---|---|
| LubeLogger | Vehicle count (all-vehicles mode), aggregate service record and reminder counts, honoring the configured vehicle ID | All charts off. No vehicle names, dates, odometer, monetary amounts or notes in charts. |
| Tandoor | Recipe, keyword and user counts from existing space/keyword endpoints | Recipes and keywords selected initially. No titles or recipe content. |
| Wallos | Active subscription count only, when the existing compact widget retrieves subscription data | Chart off. No cost, currency, subscription names or renewal dates in charts. |
| Ghostfolio | Existing today, one-year and maximum-range performance percentages, as reported by the provider version | All charts off. No net worth, holdings, investments, trade history, currency totals or comparisons. |
| SparkyFitness | Existing eaten/burned/remaining and steps readings | All charts off. No new health metrics, meals, profile data or goals. |
| Firefly III | **Deferred** | Net worth and budget display are already available in compact mode. No additional financial history or currency-sensitive calculations have been introduced. |
| ntfy | **Deferred** | The existing latest-notification endpoint returns private messages rather than a bounded aggregate. No message content, tags, topics or cached history are fetched by an extended view. Existing compact behavior is unaffected. |

For LubeLogger, Wallos, Ghostfolio and SparkyFitness, merely switching to extended mode does **not** start recording any chart. Select the desired charts individually in the additional settings; turning them all off removes their in-page history. The samples are memory-only while that dashboard is open, and do not reconstruct earlier data. Missing, invalid or unavailable readings are omitted.

The new charts use the existing API contracts only: [LubeLogger API](https://docs.lubelogger.com/Advanced/API/), existing Tandoor space and keyword counts, [Wallos subscriptions API source](https://github.com/ellite/Wallos/blob/main/api/subscriptions/get_subscriptions.php), [Ghostfolio portfolio service](https://github.com/ghostfolio/ghostfolio/blob/main/apps/api/src/app/portfolio/portfolio.service.ts), and SparkyFitness's existing dashboard stats route. [ntfy API](https://docs.ntfy.sh/subscribe/api/#fetch-latest-message) confirms that the current poll returns the actual latest message, not message counts. No additional provider routes are used here.

Examples of explicit opt-in (choose only the values you wish to display locally):

```yaml
extended: true
metricHistory: wallos.activeSubscriptions
```

```yaml
extended: true
metricHistory: sparkyfitness.steps
```

No raw monetary values or financial/health advice is added. Existing compact settings remain unchanged.
