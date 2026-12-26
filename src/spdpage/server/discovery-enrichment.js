// Existing Docker/Portainer connections may enrich a Caddy application, never create one.
// Only container listing / endpoint reads are made; ambiguous IP and port matches are discarded.
import { isIP } from "net";

import Docker from "dockerode";

import { readRaw } from "spdpage/server/config-files";
import { substituteEnvironmentVars } from "utils/config/config";
import getDockerArguments from "utils/config/docker";
import { loadYaml } from "utils/config/yaml";

const LIMIT = 10;
const TIMEOUT = 3000;
const MAX_RESPONSE = 4 * 1024 * 1024;
const label = (value) => (typeof value === "string" ? value.trim().slice(0, 120) : "");
const ip = (value) => {
  const clean = typeof value === "string" ? value.replace(/^\[|\]$/g, "") : "";
  if (!isIP(clean)) return null;
  try {
    return new URL(`http://${isIP(clean) === 6 ? `[${clean}]` : clean}`).hostname;
  } catch {
    return null;
  }
};
const address = (host, port) =>
  host && Number.isInteger(port) && port > 0 && port <= 65535 ? `${host}:${port}` : null;
const hostFromUrl = (value) => {
  try {
    return ip(new URL(value).hostname);
  } catch {
    return null;
  }
};

export function containerMetadata(containers, host, source) {
  if (!Array.isArray(containers)) return [];
  return containers.slice(0, 2000).flatMap((container) => {
    const name = label(container.Names?.[0]?.replace(/^\//, ""));
    if (!name || typeof container.Id !== "string") return [];
    const endpoints = new Set();
    const networks = Object.values(container.NetworkSettings?.Networks ?? {}).flatMap((network) =>
      [ip(network.IPAddress), ip(network.GlobalIPv6Address)].filter(Boolean),
    );
    for (const port of container.Ports ?? []) {
      if (port.Type !== "tcp") continue;
      const bind = ip(port.IP);
      const published = bind === "0.0.0.0" || bind === "[::]" ? host : bind;
      if (port.PublicPort) endpoints.add(address(published, port.PublicPort));
      networks.forEach((network) => endpoints.add(address(network, port.PrivatePort)));
    }
    endpoints.delete(null);
    return [
      {
        id: container.Id,
        addresses: [...endpoints],
        host: label(source),
        container: name,
        stack: label(container.Labels?.["com.docker.compose.project"]),
        service: label(container.Labels?.["com.docker.compose.service"]),
      },
    ];
  });
}

export function enrichApplications(applications, entries) {
  return applications.map((app) => {
    if (!app.upstream) return app;
    const matches = entries.filter(({ addresses }) => addresses.includes(app.upstream.address));
    const distinct = new Map(matches.map((item) => [item.id, item]));
    if (distinct.size !== 1) return app;
    const [{ host, stack, container, service }] = distinct.values();
    return { ...app, metadata: { host, stack, container, service } };
  });
}

// Read only configured integrations; no new API credential or unrestricted default Docker socket is requested.
const yaml = (name) => {
  try {
    return loadYaml(substituteEnvironmentVars(readRaw(name))) ?? null;
  } catch {
    return null;
  }
};

async function fromDocker() {
  const config = yaml("docker.yaml");
  if (!config || Array.isArray(config)) return [];
  return Promise.all(
    Object.entries(config)
      .slice(0, LIMIT)
      .map(async ([name, server]) => {
        try {
          if (!server || server.swarm) return null;
          const args = getDockerArguments(name);
          if (!args?.conn) return null;
          const client = new Docker({ ...args.conn, timeout: TIMEOUT });
          const containers = await client.listContainers({ all: true });
          if (!Array.isArray(containers)) return null;
          const host = ip(args.conn.host);
          return { host, entries: containerMetadata(containers, host, name) };
        } catch {
          return null;
        }
      }),
  );
}

async function portainerJson(base, path, key) {
  const response = await fetch(new URL(`${base.href.replace(/\/$/, "")}/api/${path}`), {
    method: "GET",
    headers: { "X-API-Key": key },
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok || !response.body) throw new Error("unavailable");
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE) throw new Error("tooLarge");
      chunks.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function portainerWidgets(input) {
  const results = [];
  const walk = (groups, depth = 0) => {
    if (!Array.isArray(groups) || depth > 12) return;
    for (const group of groups) {
      if (!group || typeof group !== "object") continue;
      for (const [name, value] of Object.entries(group)) {
        if (Array.isArray(value)) walk(value, depth + 1);
        else if (value) {
          const widgets = [value.widget, ...(Array.isArray(value.widgets) ? value.widgets : [])].filter(Boolean);
          widgets
            .filter((widget) => widget.type === "portainer" && !widget.kubernetes)
            .forEach((widget) => results.push({ name, widget }));
        }
      }
    }
  };
  walk(input);
  return results;
}

async function fromPortainer() {
  const widgets = new Map();
  for (const { widget, name } of portainerWidgets(yaml("services.yaml"))) {
    if (typeof widget.key !== "string" || !widget.key || !/^\d+$/.test(String(widget.env))) continue;
    try {
      const base = new URL(widget.url);
      if (!["http:", "https:"].includes(base.protocol) || base.username || base.password || base.search || base.hash)
        continue;
      widgets.set(`${base.href}|${widget.env}`, { base, widget, name });
    } catch {
      /* not configured */
    }
  }
  return Promise.all(
    [...widgets.values()].slice(0, LIMIT).map(async ({ base, widget, name }) => {
      try {
        const path = `endpoints/${widget.env}`;
        const [endpoint, containers] = await Promise.all([
          portainerJson(base, path, widget.key),
          portainerJson(base, `${path}/docker/containers/json?all=1`, widget.key),
        ]);
        if (!Array.isArray(containers)) return null;
        // A unix socket or an agent without a literal endpoint IP cannot identify the Docker host's address.
        const host = hostFromUrl(endpoint?.URL);
        return { host, entries: containerMetadata(containers, host, name) };
      } catch {
        return null;
      }
    }),
  );
}

export async function readEnrichment() {
  const sources = (await Promise.all([fromDocker(), fromPortainer()])).flat().filter(Boolean);
  return {
    entries: sources.flatMap(({ entries }) => entries),
    healthyHosts: [...new Set(sources.map(({ host }) => host).filter(Boolean))],
  };
}
