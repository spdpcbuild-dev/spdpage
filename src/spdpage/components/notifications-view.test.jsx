// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { request } from "../context";
import NotificationsView from "./notifications-view";

vi.mock("../context", () => ({ request: vi.fn() }));
vi.mock("../editor-context", () => ({ useEditor: () => ({}) }));
vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "pl" } }) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("shows actual current problems above automation notices with counts and no actions", async () => {
  request.mockImplementation((url) =>
    Promise.resolve({
      ok: true,
      data: url.endsWith("/alerts")
        ? { status: { active: ["NASTY: dysk stor2 zajęty w 96% (próg 85%)", "PI-NODE nie odpowiada"] } }
        : { notices: [{ id: "n1", name: "SPDnote", group: "Discovered", created: 1, url: "https://local" }] },
    }),
  );
  render(<NotificationsView />);
  const problems = await screen.findByRole("region", { name: "Problemy teraz" });
  const automation = await screen.findByRole("region", { name: "Zdarzenia automatyzacji" });
  expect(problems.compareDocumentPosition(automation) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(await within(problems).findByText("NASTY")).toBeTruthy();
  expect(within(problems).getByText("dysk stor2 zajęty w 96% (próg 85%)")).toBeTruthy();
  expect(within(problems).getByText("PI-NODE nie odpowiada")).toBeTruthy();
  expect(within(problems).getByText("2")).toBeTruthy();
  expect(await within(automation).findByText("Dodano aplikację: SPDnote")).toBeTruthy();
  expect(within(automation).getByText("Grupa: Discovered")).toBeTruthy();
  expect(within(automation).getByText("1")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.queryByRole("switch")).toBeNull();
  expect(request.mock.calls.map(([url]) => url)).toEqual(["/api/spdpage/alerts", "/api/spdpage/discovery"]);
  expect(request.mock.calls.every(([, options]) => !options || options.method === "GET")).toBe(true);
});

it("shows an empty state and distinguishes a failed source from zero events", async () => {
  request.mockImplementation((url) =>
    Promise.resolve(url.endsWith("/alerts") ? { ok: true, data: { status: { active: [] } } } : { ok: false }),
  );
  render(<NotificationsView />);
  expect(await screen.findByText("Brak zgłoszonych bieżących problemów.")).toBeTruthy();
  expect(
    await within(screen.getByRole("region", { name: "Zdarzenia automatyzacji" })).findByRole("alert"),
  ).toBeTruthy();
  expect(screen.queryByText("Brak zdarzeń automatyzacji.")).toBeNull();
});
