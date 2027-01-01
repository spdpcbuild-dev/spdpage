import { json } from "./ask";
import { entityIds, networkCount, networkEnabled } from "./network-settings";

const text = (value) => (typeof value === "string" ? value.slice(0, 120) : null);
const number = (value) =>
  value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value)) ? Number(value) : null;
const list = (value) => (Array.isArray(value) ? value : []);
const requiredList = (value) => {
  if (!Array.isArray(value)) throw new Error("Unrecognized list");
  return value;
};
const boolean = (value) =>
  value === true || value === "true" ? true : value === false || value === "false" ? false : null;
const headers = (widget) => ({
  ...widget.headers,
  ...(widget.username && widget.password
    ? { Authorization: `Basic ${Buffer.from(`${widget.username}:${widget.password}`).toString("base64")}` }
    : {}),
  ...(["gitea", "homeassistant"].includes(widget.type) ? { Authorization: `Bearer ${widget.key ?? ""}` } : {}),
});
const get = (widget, path) => json(widget, path, { headers: headers(widget) });
const section = async (widget, name, read) => {
  if (!networkEnabled(widget, name)) return undefined;
  try {
    return await read();
  } catch {
    return null;
  }
};
const metric = (id, value, unit) => ({ id, label: id, value: number(value), unit });
const rows = (items) => items.filter((item) => item.value !== null);

const gitea = {
  async read(widget) {
    const count = networkCount(widget);
    const includePrivate = networkEnabled(widget, "networkPrivateRepos");
    const readRepos = () =>
      get(widget, `/api/v1/repos/search?private=${includePrivate}&sort=updated&order=desc&limit=${count}`).then(
        ({ data }) => requiredList(data).filter((repo) => repo.private === false || includePrivate),
      );
    const [repos, version] = await Promise.all([
      section(widget, "networkRepos", async () =>
        (await readRepos())
          .map((repo) => ({
            id: repo.id,
            name: text(repo.full_name),
            issues: number(repo.open_issues_count),
            pulls: number(repo.open_pr_counter),
            updated: text(repo.updated_at),
            archived: boolean(repo.archived),
            private: repo.private === true,
          }))
          .filter(({ name }) => name)
          .slice(0, count),
      ),
      section(widget, "networkActivity", async () => {
        const [server, recent] = await Promise.all([get(widget, "/api/v1/version"), readRepos()]);
        return { version: text(server.version), latest: text(recent[0]?.updated_at) };
      }),
    ]);
    return { repos, version };
  },
};

const caddy = {
  async read(widget) {
    return {
      upstreams: await section(widget, "networkUpstreams", async () =>
        requiredList(await get(widget, "/reverse_proxy/upstreams"))
          // Never return raw config or addresses which could include paths or credentials.
          .map((upstream, index) => ({
            id: index,
            ...(networkEnabled(widget, "networkUpstreamAddresses") &&
            typeof upstream.address === "string" &&
            /^(?:[a-z0-9._-]+|\[[a-f0-9:]+\]):\d{1,5}$/i.test(upstream.address)
              ? { address: upstream.address }
              : {}),
            requests: number(upstream.num_requests),
            fails: number(upstream.fails),
          }))
          .sort((a, b) => (b.fails ?? 0) - (a.fails ?? 0))
          .slice(0, networkCount(widget)),
      ),
    };
  },
};

const adguard = {
  async read(widget) {
    const stats = await get(widget, "/control/stats");
    const count = networkCount(widget);
    // Only aggregated counts are returned; domains and client names/IPs never leave this server.
    const aggregate = (value) =>
      list(value)
        .flatMap((bucket) => Object.values(bucket ?? {}).map(number))
        .filter((v) => v !== null)
        .slice(0, count);
    return {
      filtering: await section(widget, "networkFiltering", async () =>
        rows([
          metric("networkBlocked", stats.num_blocked_filtering),
          metric("networkSafeBrowsing", stats.num_replaced_safebrowsing),
          metric("networkSafeSearch", stats.num_replaced_safesearch),
          metric("networkParental", stats.num_replaced_parental),
        ]),
      ),
      clients: await section(widget, "networkClients", async () => aggregate(stats.top_clients)),
      queries: await section(widget, "networkQueries", async () => {
        const queries = list(stats.dns_queries);
        const blocked = list(stats.blocked_filtering);
        return {
          total: number(stats.num_dns_queries),
          perPeriod: queries.map(number).slice(-count),
          blocked: blocked.length === queries.length ? blocked.map(number).slice(-count) : [],
        };
      }),
    };
  },
};

const mikrotik = {
  async read(widget) {
    const [resources, interfaces] = await Promise.all([
      section(widget, "networkResources", async () => {
        const resource = await get(widget, "/rest/system/resource");
        return rows([
          metric("networkCpu", resource["cpu-load"], "%"),
          metric("networkFreeRam", resource["free-memory"], "bytes"),
          metric("networkTotalRam", resource["total-memory"], "bytes"),
          metric("networkFreeDisk", resource["free-hdd-space"], "bytes"),
          metric("networkTotalDisk", resource["total-hdd-space"], "bytes"),
        ]);
      }),
      section(widget, "networkInterfaces", async () =>
        requiredList(await get(widget, "/rest/interface?.proplist=name,type,running,disabled,rx-byte,tx-byte"))
          .map((item) => ({
            name: text(item.name),
            type: text(item.type),
            running: boolean(item.running),
            disabled: boolean(item.disabled),
            rx: number(item["rx-byte"]),
            tx: number(item["tx-byte"]),
          }))
          .filter(({ name }) => name)
          .slice(0, networkCount(widget)),
      ),
    ]);
    return { resources, interfaces };
  },
};

const homeassistant = {
  async read(widget) {
    return {
      entities: await section(widget, "networkEntities", async () =>
        Promise.all(
          entityIds(widget).map(async (id) => {
            try {
              const entity = await get(widget, `/api/states/${encodeURIComponent(id)}`);
              return {
                id,
                name: text(entity.attributes?.friendly_name) ?? id,
                state: text(entity.state),
                unit: text(entity.attributes?.unit_of_measurement),
              };
            } catch {
              return { id, name: id, state: null };
            }
          }),
        ),
      ),
    };
  },
};

export const networkReaders = { gitea, caddy, adguard, mikrotik, homeassistant };
