// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { ChartSessionsProvider } from "./chart-sessions";
import { FullContext } from "./full";
import PeanutDetails from "./peanut-view";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("actually polls the UPS at the selected cadence and changes mode without remounting", async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(async () => ({ "ups.load": 21 }));
  const config = { provider: () => new Map(), fetcher, isVisible: () => true, isOnline: () => true };
  const widget = {
    type: "peanut",
    service_group: "Lab",
    service_name: "UPS",
    index: 0,
    peanutDetails: "none",
    peanutCharts: "ups.load",
  };
  const view = (hostCharts, hostsEvery) => (
    <SWRConfig value={config}>
      <AppearanceContext.Provider value={{ appearance: { hostCharts, hostsEvery } }}>
        <PeanutDetails widget={widget} />
      </AppearanceContext.Provider>
    </SWRConfig>
  );
  const advance = async (ms) => act(async () => vi.advanceTimersByTimeAsync(ms));
  const rendered = render(view("day", 5));
  await advance(0);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(screen.getByText("21 %")).toBeTruthy();
  rendered.rerender(view("live", 5));
  await advance(0);
  expect(fetcher).toHaveBeenCalledTimes(2);
  await advance(5000);
  expect(fetcher).toHaveBeenCalledTimes(3);
  rendered.rerender(view("live", 1));
  await advance(0);
  expect(fetcher).toHaveBeenCalledTimes(4);
  await advance(3000);
  expect(fetcher).toHaveBeenCalledTimes(7);
  expect(screen.getByRole("img").querySelectorAll("circle").length).toBeGreaterThan(2);
});

it("keeps polling and resumes the same chart after closing its preview", async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(async () => ({ "ups.load": 30 }));
  const config = { provider: () => new Map(), fetcher, isVisible: () => true, isOnline: () => true };
  const widget = {
    type: "peanut",
    service_group: "Lab",
    service_name: "UPS",
    index: 0,
    peanutDetails: "none",
    peanutCharts: "ups.load",
  };
  const view = (open) => (
    <SWRConfig value={config}>
      <AppearanceContext.Provider value={{ appearance: { hostCharts: "live", hostsEvery: 1 } }}>
        <ChartSessionsProvider>
          <PeanutDetails widget={widget} collectOnly />
          {open && (
            <FullContext.Provider value={true}>
              <PeanutDetails widget={widget} />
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
  expect(screen.getByRole("img").querySelectorAll("circle")).toHaveLength(4);
  rendered.rerender(view(false));
  await advance(3000);
  expect(fetcher).toHaveBeenCalledTimes(7);
  rendered.rerender(view(true));
  expect(screen.getByRole("img").querySelectorAll("circle")).toHaveLength(7);
});
