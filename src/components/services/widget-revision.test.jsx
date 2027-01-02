// @vitest-environment jsdom
import { waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import { expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { widgetRevisions } from "utils/config/widget-revision";
import { formatProxyUrl } from "utils/proxy/api-helpers";

import Widget from "./widget";

vi.mock("widgets/components", async () => ({
  default: { homebox: (await import("widgets/homebox/component")).default },
}));
const scope = ["g", "s", 0];
const raw = {
  type: "homebox",
  url: "https://private.test",
  username: "old",
  password: "secret-a",
  extended: true,
  metricHistory: "homebox.items",
};
const frontend = (config) => ({
  type: config.type,
  extended: true,
  metricHistory: config.metricHistory,
  fields: ["items"],
  service_group: "g",
  service_name: "s",
  index: 0,
  ...widgetRevisions(config, ...scope),
});

it("switches an extended widget's connection in place without retaining the prior account's cached values or history", async () => {
  const first = frontend(raw);
  const next = frontend({ ...raw, username: "new", password: "secret-b" });
  const firstAddress = formatProxyUrl(first);
  const nextAddress = formatProxyUrl(next);
  expect(firstAddress).not.toBe(nextAddress);
  let release;
  const secondResponse = new Promise((resolve) => {
    release = resolve;
  });
  const provider = () => new Map();
  const fetcher = vi.fn((url) => (url === firstAddress ? { items: 12345 } : secondResponse));
  const service = { href: "https://same-public-link.test" };
  const render = (widget) => (
    <SWRConfig value={{ provider, fetcher, dedupingInterval: 0 }}>
      <Widget service={service} widget={widget} />
    </SWRConfig>
  );
  const { container, rerender } = renderWithProviders(render(first), { settings: { hideErrors: true } });
  const chart = () => container.querySelector('[data-metric-history="homebox.items"]');
  await waitFor(() => expect(chart()?.querySelector("strong")?.textContent?.replace(/\D/g, "")).toBe("12345"));
  rerender(render(next));
  expect(chart()?.querySelectorAll("circle")).toHaveLength(0);
  expect(container.textContent).not.toMatch(/12[,\s]?345/);
  release({ items: 42 });
  await waitFor(() => expect(chart()?.querySelector("strong")?.textContent).toBe("42"));
  expect(chart().querySelectorAll("circle")).toHaveLength(1);
  expect(fetcher.mock.calls.map(([url]) => url)).toContain(nextAddress);
});
