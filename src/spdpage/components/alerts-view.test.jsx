// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { discoveryEvents, hostEvents, thresholds } from "../alert-events";
import { request } from "../context";
import AlertsView from "./alerts-view";

vi.mock("../context", () => ({ request: vi.fn() }));
vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "pl" } }) }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("edits all event filters with dashboard switches without submitting or clearing channel secrets", async () => {
  const settings = {
    minutes: 3,
    thresholds,
    events: { bookmark: true },
    ntfy: { on: false },
    discord: { on: true, url: "__saved__" },
    telegram: { on: false },
  };
  request.mockResolvedValue({ ok: true, data: { settings, status: { active: ["A host: CPU 99%"], problem: {} } } });
  render(<AlertsView />);
  const cpu = await screen.findByRole("switch", { name: "Wysokie obciążenie CPU" });
  expect(screen.getAllByRole("switch")).toHaveLength(hostEvents.length + discoveryEvents.length + 3);
  expect(cpu.className).toBe("sp-switch");
  expect(screen.queryByText("A host: CPU 99%")).toBeNull();
  fireEvent.click(cpu);
  fireEvent.change(screen.getByLabelText("Próg CPU (%)"), { target: { value: "82" } });
  fireEvent.click(screen.getByRole("switch", { name: "Dodano zakładkę" }));
  expect(request).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));
  await screen.findByRole("button", { name: "Zapisz" });
  const [, options] = request.mock.calls[1];
  expect(options.method).toBe("PUT");
  expect(JSON.parse(options.body)).toMatchObject({
    events: { cpu: true, bookmark: false },
    thresholds: { cpu: "82" },
    discord: settings.discord,
  });
});
