// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, expect, it, vi } from "vitest";
import { AppearanceContext } from "../context";
import { ChartSessionsProvider } from "./chart-sessions";
import { FullContext } from "./full";
import NetdataDetails, { NetdataCollector } from "./netdata-view";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("keeps retrieving the selected source's real historical samples without an open preview", async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(async () => ({
    ok: true,
    json: async () => ({
      id: "system.cpu",
      title: "CPU",
      units: "%",
      dimensions: ["user"],
      points: [
        [Math.floor(Date.now() / 1000) - 2, 10],
        [Math.floor(Date.now() / 1000) - 1, 20],
      ],
    }),
  }));
  vi.stubGlobal("fetch", fetcher);
  const config = { provider: () => new Map(), isVisible: () => true, isOnline: () => true };
  const widget = {
    type: "netdata",
    service_group: "Lab",
    service_name: "Netdata",
    index: 0,
    netdataReadings: '["system.cpu"]',
    netdataCharts: '["system.cpu"]',
  };
  const view = (open) => (
    <SWRConfig value={config}>
      <AppearanceContext.Provider value={{ appearance: { hostCharts: "live", hostsEvery: 1 } }}>
        <ChartSessionsProvider>
          <NetdataCollector widget={widget} />
          {open && (
            <FullContext.Provider value={true}>
              <NetdataDetails widget={widget} />
            </FullContext.Provider>
          )}
        </ChartSessionsProvider>
      </AppearanceContext.Provider>
    </SWRConfig>
  );
  const advance = async (ms) => act(async () => vi.advanceTimersByTimeAsync(ms));
  const rendered = render(view(false));
  await advance(3000);
  expect(fetcher).toHaveBeenCalledTimes(4);
  expect(screen.queryByRole("img")).toBeNull();
  rendered.rerender(view(true));
  expect(screen.getByRole("img")).toBeTruthy();
  rendered.rerender(view(false));
  const count = fetcher.mock.calls.length;
  await advance(3000);
  expect(fetcher.mock.calls.length).toBeGreaterThanOrEqual(count + 3);
  rendered.rerender(view(true));
  expect(screen.getByRole("img")).toBeTruthy();
});
