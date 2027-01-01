import { beforeEach, expect, it, vi } from "vitest";

import { forget } from "./ask";
import { opsReaders } from "./ops-reader";
import { opsChange, opsSelection } from "./ops-settings";

const { askLocal } = vi.hoisted(() => ({ askLocal: vi.fn() }));
vi.mock("spdpage/gaming/local", async (load) => ({ ...(await load()), askLocal }));
const response = (value, status = 200, headers = {}) => ({ status, body: Buffer.from(JSON.stringify(value)), headers });
const widget = { url: "https://example.test", key: "secret-key", username: "reader", password: "secret-pass" };

beforeEach(() => {
  forget();
  askLocal.mockReset();
  vi.unstubAllGlobals();
});

it("uses Grafana admin counts and typed Alertmanager states; private labels are not serialized without opt-in", async () => {
  askLocal.mockImplementation(async (url) =>
    url.endsWith("/api/admin/stats")
      ? response({ dashboards: 0, datasources: 4, orgs: 2, secret: "KEY" })
      : response([
          {
            labels: { alertname: "Private Alert", instance: "private.example" },
            status: { state: "active" },
            startsAt: "2026-01-01T10:00:00Z",
            annotations: { secret: "KEY" },
          },
        ]),
  );
  const data = await opsReaders.grafana.read({ ...widget, type: "grafana", version: 2, alerts: "grafana" });
  expect(data.sections[0].rows[0].fields[0].value).toBe(0);
  expect(data.sections[1].rows[0].fields[0].value).toBe(1);
  expect(data.sections[2].rows[0].status).toBe("active");
  expect(JSON.stringify(data)).not.toMatch(/Private Alert|private.example|KEY/);
  const opted = await opsReaders.grafana.read({
    ...widget,
    type: "grafana",
    version: 2,
    opsDetails: "alertList,names,dates",
  });
  expect(opted.sections[0].rows[0].name).toBe("Private Alert");
  expect(opted.sections[0].rows[0].fields[0].label).toBe("started");
  expect(askLocal).toHaveBeenLastCalledWith(
    "https://example.test/api/alertmanager/grafana/api/v2/alerts",
    expect.objectContaining({ headers: expect.objectContaining({ Authorization: expect.stringMatching(/^Basic /) }) }),
  );
});

it("Dockhand does not mistake offline initialized counters or unavailable metrics for zero", async () => {
  askLocal.mockResolvedValue(
    response([
      { id: 1, name: "Private host", online: false, containers: { total: 0 } },
      {
        id: 2,
        name: "Host2",
        online: true,
        containers: { total: 0, running: 0 },
        metrics: { cpuPercent: 0 },
        images: { total: 0 },
      },
    ]),
  );
  const result = await opsReaders.dockhand.read({
    ...widget,
    type: "dockhand",
    opsDetails: "status,containers,cpu,memory,images",
  });
  const [unavailable, available] = result.sections[0].rows;
  expect(unavailable.fields).toEqual([]);
  expect(available.fields).toContainEqual({ label: "cpu", value: 0, unit: "percent" });
  expect(available.fields.some(({ label }) => label === "memory")).toBe(false);
  expect(JSON.stringify(result)).not.toMatch(/Private host|Host2/);
});

it("Dockhand local auth reuses a server-side cookie without disclosing it or bypassing MFA", async () => {
  askLocal.mockImplementation(async (url, opts) =>
    url.endsWith("/auth/login")
      ? response({ success: true }, 200, { "set-cookie": ["dockhand_session=COOKIE; HttpOnly"] })
      : opts.headers.Cookie === "dockhand_session=COOKIE"
        ? response([])
        : response({}, 401),
  );
  const result = await opsReaders.dockhand.read({ ...widget, key: undefined, type: "dockhand" });
  expect(result.sections[0].rows).toEqual([]);
  expect(JSON.stringify(result)).not.toContain("COOKIE");
  expect(askLocal).toHaveBeenLastCalledWith(
    "https://example.test/api/dashboard/stats",
    expect.objectContaining({ headers: expect.objectContaining({ Cookie: "dockhand_session=COOKIE" }) }),
  );
  forget();
  askLocal.mockImplementation(async (url) =>
    url.endsWith("/auth/login") ? response({ requiresMfa: true }) : response({}, 401),
  );
  expect((await opsReaders.dockhand.read({ ...widget, key: undefined, type: "dockhand" })).sections[0].error).toBe(
    true,
  );
});

it("Komodo issues only fixed read requests and distinguishes absent counts", async () => {
  askLocal.mockResolvedValue(response({ total: 0, healthy: 0 }));
  const result = await opsReaders.komodo.read({
    ...widget,
    type: "komodo",
    secret: "KEY",
    opsDetails: "servers,stateCounts",
  });
  expect(result.sections[0].rows.map((entry) => entry.id)).toEqual(["total", "healthy"]);
  expect(askLocal).toHaveBeenCalledTimes(1);
  expect(askLocal).toHaveBeenCalledWith(
    "https://example.test/read",
    expect.objectContaining({ method: "POST", body: JSON.stringify({ type: "GetServersSummary", params: {} }) }),
  );
});

it("WUD treats registry errors and missing results as unknown, never current", async () => {
  askLocal.mockResolvedValue(
    response([
      {
        name: "Private container",
        status: "running",
        updateAvailable: false,
        error: { message: "PRIVATE ERROR" },
        image: { tag: { value: "1" } },
        result: { tag: "2" },
      },
      { name: "Other", updateAvailable: false },
      { name: "New", updateAvailable: true, result: { tag: "3" } },
    ]),
  );
  const result = await opsReaders.whatsupdocker.read({ ...widget, type: "whatsupdocker" });
  expect(result.sections[0].rows.map((row) => row.status)).toEqual(["error", "available", "unknown"]);
  expect(JSON.stringify(result)).not.toMatch(/Private container|PRIVATE ERROR|Other/);
  const opted = await opsReaders.whatsupdocker.read({
    ...widget,
    type: "whatsupdocker",
    opsDetails: "names,versions,updates",
  });
  expect(opted.sections[0].rows[0].fields[0].value).toBe("1");
});

it("UptimeRobot read-only POST fetches limited actual samples without passwords, URLs or labels", async () => {
  const mockFetch = vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      stat: "ok",
      pagination: { total: 80 },
      monitors: [
        {
          friendly_name: "PRIVATE MONITOR",
          url: "https://private.example",
          http_password: "PRIVATE PASS",
          status: 2,
          custom_uptime_ratios: "100.0-99.0-98.0",
          response_times: [
            { datetime: 10, value: 0 },
            { datetime: 20, value: null },
            { datetime: 30, value: 12 },
          ],
          logs: [{ type: 98, datetime: 10, duration: 0 }],
        },
      ],
    }),
  }));
  vi.stubGlobal("fetch", mockFetch);
  const data = await opsReaders.uptimerobot.read({
    ...widget,
    type: "uptimerobot",
    opsDetails: "status,uptime,logs,response",
  });
  const monitor = data.sections[0].rows[1];
  expect(monitor.fields.map(({ value }) => value)).toEqual([100, 99, 98]);
  expect(monitor.samples).toEqual([
    { at: 10000, value: 0 },
    { at: 30000, value: 12 },
  ]);
  expect(monitor.logs[0].state).toBe("started");
  expect(JSON.stringify(data)).not.toMatch(/PRIVATE|private.example/);
  const params = new URLSearchParams(mockFetch.mock.calls[0][1].body);
  expect(params.get("response_times_limit")).toBe("20");
  expect(params.get("limit")).toBe("50");
  expect(params.get("api_key")).toBe(widget.key);
  expect(params.has("http_request_details")).toBe(false);
  expect(mockFetch.mock.calls[0][1].redirect).toBe("error");
});

it("all switches can be disabled persistently and private names default off", () => {
  for (const type of ["grafana", "whatsupdocker", "dockhand", "uptimerobot"])
    expect(opsSelection(type)).not.toContain("names");
  expect(opsChange("grafana", "counts", "counts", false)).toBe("none");
  expect(opsSelection("grafana", "none")).toEqual([]);
});

it("Komodo explicitly selected lists use bounded read operations, no names/addresses unless opted in", async () => {
  askLocal.mockResolvedValue(
    response([
      { name: "private-server", info: { state: "Ok", address: "private-address", err: { secret: "private-error" } } },
    ]),
  );
  const result = await opsReaders.komodo.read({ ...widget, type: "komodo", opsDetails: "serverList", opsLimit: 2 });
  expect(result.sections[0].rows[0].status).toBe("healthy");
  expect(JSON.stringify(result)).not.toContain("private");
  expect(askLocal).toHaveBeenCalledWith(
    "https://example.test/read",
    expect.objectContaining({ body: JSON.stringify({ type: "ListServers", params: { page: 0, limit: 2 } }) }),
  );
});
