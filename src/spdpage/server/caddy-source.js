// Adapted Caddy JSON, not the administrative API. Only the operator can select the mounted source.
// An adapter returns exact DNS names, origin URLs and unambiguous upstreams; it never exposes raw configuration.
import { closeSync, constants, fstatSync, openSync, readSync } from "fs";
import { isIP } from "net";

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_ROUTES = 1000;
const dns = (value) => {
  const name = typeof value === "string" ? value.toLowerCase().replace(/\.$/, "") : "";
  return name.length <= 253 &&
    !isIP(name) &&
    name.split(".").every((part) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))
    ? name
    : null;
};
const invalid = () => new Error("invalidSource");

function endpoint(proxy) {
  if (proxy.dynamic_upstreams || proxy.upstreams?.length !== 1) return null;
  const dial = proxy.upstreams[0]?.dial;
  if (typeof dial !== "string" || !/^(?:\[[a-f0-9:]+\]|[\d.]+):\d{1,5}$/i.test(dial)) return null;
  const [host, port] = [dial.slice(0, dial.lastIndexOf(":")), Number(dial.split(":").at(-1))];
  if (!isIP(host.replace(/^\[|\]$/g, "")) || port < 1 || port > 65535) return null;
  const transport = proxy.transport;
  if (transport && transport.protocol !== "http") return null;
  return { address: `${host}:${port}`, url: `${transport?.tls ? "https" : "http"}://${host}:${port}` };
}

// Only host-only matchers on a root route are eligible. A different path, a wildcard, an expression, an
// authentication matcher or an ambiguous scheme cannot be interpreted as a complete application.
function routeHosts(route, inherited) {
  if (!route.match?.length) return inherited;
  const hosts = new Set();
  for (const match of route.match) {
    if (!Array.isArray(match?.host) || Object.keys(match).some((key) => key !== "host")) return null;
    for (const name of match.host.map(dns)) {
      if (name && (!inherited || inherited.includes(name))) hosts.add(name);
    }
  }
  return [...hosts];
}

function scheme(server, host) {
  const listen = server.listen;
  if (!Array.isArray(listen) || !listen.length) return null;
  const all80 = listen.every((value) => typeof value === "string" && /:80$/.test(value));
  const all443 = listen.every((value) => typeof value === "string" && /:443$/.test(value));
  if (all80 && !server.tls_connection_policies?.length) return "http";
  if (
    all443 &&
    (server.tls_connection_policies?.length ||
      (!server.automatic_https?.disable && !server.automatic_https?.skip?.includes(host)))
  )
    return "https";
  return null;
}

export function parseCaddy(config, sourceId = "caddy-file") {
  const servers = config?.apps?.http?.servers;
  if (!servers || typeof servers !== "object" || Array.isArray(servers) || !Object.keys(servers).length)
    throw invalid();
  const candidates = new Map();
  const present = new Set();
  let visited = 0;
  let complete = true;

  const walk = (routes, server, inherited = null, depth = 0) => {
    if (!Array.isArray(routes) || depth > 16) throw invalid();
    for (const route of routes) {
      visited += 1;
      if (visited > MAX_ROUTES || !route || !Array.isArray(route.handle)) throw invalid();
      if (route.match !== undefined && !Array.isArray(route.match)) throw invalid();
      for (const match of route.match ?? []) {
        if (match?.host !== undefined && !Array.isArray(match.host)) throw invalid();
        if (match?.host?.some((name) => typeof name !== "string" || name.includes("*") || name.includes("{")))
          complete = false;
        (match?.host ?? [])
          .map(dns)
          .filter(Boolean)
          .forEach((host) => present.add(host));
      }
      const hosts = routeHosts(route, inherited);
      // A conditional route may still be a known application; do not infer disappearance from it.
      if (hosts === null && route.match?.length) {
        complete = false;
        continue;
      }
      for (const handler of route.handle) {
        if (!handler || typeof handler.handler !== "string") throw invalid();
        if (handler.handler === "subroute") walk(handler.routes, server, hosts, depth + 1);
        else if (handler.handler === "reverse_proxy" && hosts?.length) {
          const upstream = endpoint(handler);
          for (const host of hosts) {
            const protocol = scheme(server, host);
            if (!protocol) {
              complete = false;
              continue;
            }
            const result = { sourceId, dns: host, url: `${protocol}://${host}`, upstream };
            const old = candidates.get(host);
            if (old && JSON.stringify(old) !== JSON.stringify(result)) {
              candidates.set(host, { ...result, upstream: null });
              complete = false;
            } else candidates.set(host, result);
          }
        }
      }
    }
  };
  Object.values(servers).forEach((server) => walk(server?.routes, server));
  // An empty snapshot might be a bad export. It is never a green scan or evidence of deletion.
  if (!candidates.size) throw new Error("emptySource");

  // Multiple aliases to the same *known* endpoint are one application. Different IP:port values stay distinct.
  const groups = new Map();
  [...candidates.values()]
    .sort((a, b) => a.dns.localeCompare(b.dns))
    .forEach((route) => {
      const key = route.upstream?.url ?? route.dns;
      const former = groups.get(key);
      if (former) former.aliases.push(route.dns);
      else groups.set(key, { ...route, aliases: [route.dns] });
    });
  return { sourceId, applications: [...groups.values()], present: [...present], complete };
}

export function sourceConfigured() {
  return Boolean(process.env.SPDPAGE_CADDY_CONFIG);
}

export function readCaddy() {
  if (!sourceConfigured()) throw new Error("noSource");
  let fd;
  try {
    fd = openSync(process.env.SPDPAGE_CADDY_CONFIG, constants.O_RDONLY | constants.O_NONBLOCK);
    const stat = fstatSync(fd);
    if (!stat.isFile() || !stat.size || stat.size > MAX_BYTES) throw invalid();
    const buffer = Buffer.alloc(stat.size + 1);
    const bytes = readSync(fd, buffer, 0, buffer.length, 0);
    if (bytes !== stat.size || fstatSync(fd).mtimeMs !== stat.mtimeMs) throw invalid();
    return parseCaddy(JSON.parse(buffer.subarray(0, bytes).toString("utf8")));
  } catch (error) {
    // Never return the path, a JSON parsing excerpt, headers or credentials from the proxy configuration.
    throw new Error(error.message === "emptySource" ? "emptySource" : "invalidSource");
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}
