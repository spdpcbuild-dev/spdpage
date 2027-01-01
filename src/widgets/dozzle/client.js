// A small reader of Dozzle (https://dozzle.dev). It only reads: nothing here starts, stops or updates a container.
import { askLocal, baseOf, checked, jsonOf } from "spdpage/gaming/local";
import { createNetwork, HOUR, mark, ReaderError, SECOND } from "spdpage/gaming/reader";

import { dozzleAuthMode } from "./auth";

const network = createNetwork();
export const { forget } = network;
const LONGEST = 40 * 1024 * 1024; // the first event carries the recent readings of every container
const ROWS = 10;

// Dozzle has no plain list of containers; its stream of events begins with one.
const wanted = /(?:^|\n)event: ?containers-changed\r?\ndata: ?([^\n]*?)\r?\n\r?\n/;

function reader(widget) {
  const { url, username, password } = widget;
  const mode = dozzleAuthMode(widget);
  const base = baseOf(url);
  const place = mark(`${base}|${mode}|${username}|${password}`);
  const keep = (name, life, work) => network.remember(`${place}:${name}`, life, work);

  const login = () =>
    keep("session", 12 * HOUR, async () => {
      if (!username || !password) throw new ReaderError("key");
      const { status, headers } = await askLocal(`${base}/api/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ username, password }).toString(),
      });
      const [, session] = /(?:^|\n)jwt=([^;]+)/.exec((headers["set-cookie"] ?? []).join("\n")) ?? [];
      if (status !== 200 || !session) throw new ReaderError("key");
      return session;
    });

  // Anonymous mode never sends credentials; authenticated mode retries a rejected session once.
  const ask = async (path, options) => {
    const send = (session) =>
      askLocal(`${base}${path}`, { ...options, headers: session ? { Cookie: `jwt=${session}` } : {} });
    const answer = await send(mode === "simple" ? await login() : null);
    if (![401, 403].includes(answer.status)) return checked(answer);
    if (mode === "none") throw new ReaderError("key");
    network.drop(`${place}:session`);
    return checked(await send(await login()));
  };

  return {
    containers: () =>
      keep("containers", 20 * SECOND, async () => {
        let tail = "";
        let begun = false;
        const answer = await ask("/api/events/stream", {
          limit: LONGEST,
          // The list is long: look only at the end of what came, for the empty line that closes it.
          enough: (chunk) => {
            const text = tail + chunk.toString("latin1");
            const start = begun ? 0 : text.indexOf("event: containers-changed");
            begun ||= start >= 0;
            tail = text.slice(-40);
            return begun && text.indexOf("\n\n", Math.max(0, start)) >= 0;
          },
        });
        const data = wanted.exec(answer.body.toString("utf8"))?.[1];
        if (!data) throw new ReaderError("missing"); // something answers, but it is not Dozzle
        return JSON.parse(data);
      }),
    updates: () => keep("updates", HOUR, async () => jsonOf(await ask("/api/image/check"))),
  };
}

const latest = (stats) => {
  const last = Array.isArray(stats) ? stats.at(-1) : null;
  return last && typeof last === "object" ? last : null;
};

const reasonOf = (container) => {
  if (container.health === "unhealthy") return "unhealthy";
  if (["restarting", "dead", "paused"].includes(container.state)) return container.state;
  return container.state === "running" ? null : "stopped";
};
const order = ["unhealthy", "restarting", "dead", "paused", "stopped"];

const pending = new Map();

export async function readDozzle(widget, rows = ROWS) {
  const read = reader(widget);
  const containers = (await read.containers()) ?? [];
  // Asking registries takes long, so the tile does not wait for it; the number comes with one of the next readings.
  const id = mark(`${widget.url}|${dozzleAuthMode(widget)}|${widget.username}|${widget.password}`);
  let checks = pending.get(id)?.value ?? null;
  const asked = read.updates().then(
    (value) => pending.set(id, { value: Array.isArray(value) ? value : [] }),
    () => {},
  );
  if (checks === null) {
    await Promise.race([asked, new Promise((resolve) => setTimeout(resolve, 3000))]);
    checks = pending.get(id)?.value ?? null;
  }
  const outdated = new Map(
    (checks ?? [])
      .filter(({ result }) => result?.status === "update-available")
      .map((check) => [check.id, check.result]),
  );
  const present = containers.filter((container) => container.state !== "deleted");
  const row = (container) => ({ id: container.id, name: container.name, image: container.image, host: container.host });
  const running = present.filter(({ state }) => state === "running");
  const troubled = present
    .map((container) => ({ ...row(container), reason: reasonOf(container), since: container.finishedAt ?? null }))
    .filter(({ reason }) => reason)
    .sort((a, b) => order.indexOf(a.reason) - order.indexOf(b.reason) || a.name.localeCompare(b.name));
  const versions = (container) => ({
    from: outdated.get(container.id).currentVersion ?? null,
    to: outdated.get(container.id).latestVersion ?? null,
  });
  const fresh = present.filter(({ id: container }) => outdated.has(container));
  const busy = running
    .map((container) => ({ ...row(container), stats: latest(container.stats) }))
    .filter(({ stats }) => Number.isFinite(stats?.cpu))
    .sort((a, b) => b.stats.cpu - a.stats.cpu)
    .slice(0, 3)
    .map(({ stats, ...rest }) => ({ ...rest, cpu: stats.cpu, memory: stats.memoryUsage ?? null }));
  return {
    numbers: {
      running: running.length,
      stopped: troubled.filter(({ reason }) => reason === "stopped").length,
      unhealthy: troubled.filter(({ reason }) => ["unhealthy", "restarting", "dead"].includes(reason)).length,
      updates: checks === null ? null : fresh.length,
      total: present.length,
    },
    several: new Set(present.map(({ host }) => host)).size > 1,
    troubled: troubled.slice(0, rows),
    updates: fresh.slice(0, rows).map((container) => ({ ...row(container), ...versions(container) })),
    // All of them, for who looks for newer versions of the applications on the page.
    ...(rows === Infinity && {
      containers: present.map((container) => {
        const newer = outdated.has(container.id);
        return { ...row(container), newer, ...(newer && versions(container)) };
      }),
    }),
    busy,
  };
}
