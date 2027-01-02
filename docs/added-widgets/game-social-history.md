**English** | [Polski](game-social-history.pl.md)

# Game servers, social instance and development counts

Five existing widgets gain independently selectable **Observed history** charts in the extended view. Use the existing widget URL, server type and credentials; the charts read the exact same compact responses and do not send additional requests.

| Widget | Numeric observations |
| --- | --- |
| GameDig | Current players, maximum players, bots, response latency (ms) |
| Minecraft | Current player count and response latency (ms); maximum capacity remains visible in the compact player ratio |
| Mastodon | Instance user, published status and known domain counts |
| Azure DevOps | Pull requests returned by the existing configured repository request, matching configured-account PRs and PRs with an approval vote in the returned response. These are counts of the existing response, not an independently paginated total. |
| GitLab | Configured user association counts: projects, merge requests, issues, groups |

History is local to the live dashboard session and starts from real observed values. Missing responses, game-server offline states and unavailable fields are gaps, never zero readings; a genuine reported zero is charted. Charts and compact fields are independent. There is no historical backfill and no new API permission. The chart data contains no user/player names, PR titles, identifiers or private posts. Minecraft player samples are discarded before sending status to the browser. Mastodon returns only its existing aggregate stats, not contact details or content.

## Read-only API contracts

- [GameDig query response](https://github.com/gamedig/node-gamedig/blob/master/README.md) (configured game server query).
- [MinecraftStatusPinger documentation](https://github.com/woodendoors7/MinecraftStatusPinger) (configured server status/ping).
- [Mastodon V1 Instance entity](https://docs.joinmastodon.org/entities/V1_Instance/) (`GET /api/v1/instance`).
- [Azure DevOps Get Pull Requests](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-requests/get-pull-requests?view=azure-devops-rest-7.1) (existing configured repository's GET and pipeline status; never modifies PRs/builds).
- [GitLab Users API association counts](https://docs.gitlab.com/api/users/#retrieve-a-count-of-a-users-projects-groups-issues-and-merge-requests) (existing `GET /users/:id/associations_count`; requires matching user or authorized administrator).

All six interface languages retain the existing translated field labels. Live acceptance requires the user's configured instances; the offline tests use contract fixtures, not production data.
