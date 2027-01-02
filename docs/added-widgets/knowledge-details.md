**English** | [Polski](knowledge-details.pl.md) · [All added widgets](README.md)

# Household and knowledge — aggregate extended views

Select **Extended** in the normal widget mode dropdown and save. In the additional settings, choose which independent charts and aggregate detail blocks to show. The compact tile and its existing settings remain intact.

| Widget | Extended chart readings | Additional numeric details |
|---|---|---|
| Homebox | Items, warranties, locations, labels, users | No item names, notes, prices or financial history |
| Mealie | Recipes, categories, tags and users from the configured v1/v2 statistics response | No recipe or meal-plan titles |
| Paperless-ngx | Total and inbox document counts | Tags, correspondents, document types, storage paths, indexed characters, grouped PDF/image/text/other document counts |
| PlantIt | Plants, diary-entry count, image count, botanical species count | No diary contents or images |
| Changedetection.io | Observed watches and unviewed changes | Active, paused, errored, muted and never-checked watch counts |
| FreshRSS | Unread entries and subscriptions | No feeds, article names or URLs |
| Miniflux | Read and unread entries | Feeds with unread entries and feeds reporting any counters (not total subscriptions) |

The charts display only observed valid numeric values while the page is open. If a provider version omits a field, that value is unavailable, rather than replaced with zero. Homebox financial metrics are deliberately excluded from the extended chart picker; the old compact value setting has not changed.

The read-only requests used by the existing widgets remain unchanged, and the extra detail blocks use the same cached API responses. No document text, feed names, watch URLs, error strings, identifiers or raw MIME labels are displayed in the new detail blocks. No mark-as-read, content retrieval, refresh/recheck, creation or deletion actions are added. Homebox and FreshRSS session caching is isolated by the saved widget identity and credentials.

Read-only contracts verified for the additional details:
- [Paperless-ngx StatisticsView](https://github.com/paperless-ngx/paperless-ngx/blob/dev/src/documents/views.py), scoped to the current user's existing permissions.
- [Changedetection.io Watch API](https://github.com/dgtlmoon/changedetection.io/blob/master/changedetectionio/api/Watch.py) and [OpenAPI](https://github.com/dgtlmoon/changedetection.io/blob/master/docs/api-spec.yaml); no recheck argument is sent.
- [Miniflux feed counters](https://github.com/miniflux/v2/blob/main/internal/api/README.md#get-v1feedscounters), where feeds with no read/unread entries may be absent from the returned maps.

Chart-only integrations use established endpoints already in SPDpage: Homebox group statistics, Mealie [migration guide](https://docs.mealie.io/contributors/developers-guide/migration-guide/), PlantIt statistics, and FreshRSS Google Reader [API](https://freshrss.github.io/FreshRSS/en/developers/06_GoogleReader_API.html). No new endpoint is assumed for those services.

Optional example:

```yaml
extended: true
metricHistory: paperlessngx.inbox,paperlessngx.total
knowledgeDetails: tag_count,document_type_count,pdf,image
```

Set `knowledgeDetails: none` to hide all extra blocks or `metricHistory: none` to hide all charts independently. These settings are available in the shared editor.
