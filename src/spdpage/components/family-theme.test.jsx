// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";

import { AppearanceProvider, useAppearance } from "../context";
import { defaults } from "../defaults";
import FamilyTheme from "./family-theme";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "pl" } }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const themes = [
  { id: "nebula", name: "Nebula", mode: "dark" },
  { id: "orbit", name: "Orbit", mode: "light" },
  { id: "glass", name: "Glass", mode: "dark" },
];
const first = { slug: "dom", theme: "nebula", wallpaper: "none" };

function CurrentTheme() {
  const { appearance } = useAppearance();
  return (
    <output data-testid="appearance">
      {appearance.theme}/{appearance.wallpaper}
    </output>
  );
}

function TestPage() {
  const [page, setPage] = useState(first);
  return (
    <AppearanceProvider initial={{ appearance: { ...defaults, ...first }, themes }}>
      <FamilyTheme page={page} onTheme={(theme) => setPage((old) => ({ ...old, theme }))} />
      <CurrentTheme />
      <button type="button" onClick={() => setPage((old) => ({ ...old, theme: "glass" }))}>
        Refresh
      </button>
    </AppearanceProvider>
  );
}

it("saves only the theme and applies it, then follows server-side updates", async () => {
  const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ theme: "orbit" }) });
  vi.stubGlobal("fetch", fetcher);
  render(<TestPage />);
  const select = screen.getByRole("combobox", { name: "Motyw" });
  expect(select.value).toBe("nebula");
  fireEvent.change(select, { target: { value: "orbit" } });
  await waitFor(() => expect(screen.getByTestId("appearance").textContent).toBe("orbit/none"));
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[0][0]).toBe("/api/spdpage/pages");
  expect(fetcher.mock.calls[0][1].headers["X-SPDpage"]).toBe("1");
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ action: "theme", slug: "dom", theme: "orbit" });
  fireEvent.click(screen.getByText("Refresh"));
  await waitFor(() => expect(screen.getByTestId("appearance").textContent).toBe("glass/none"));
  expect(select.value).toBe("glass");
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it("keeps the previous theme and displays a translated error on a failed write", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "write" }) }));
  render(<TestPage />);
  const select = screen.getByRole("combobox", { name: "Motyw" });
  fireEvent.change(select, { target: { value: "orbit" } });
  await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Nie zapisano"));
  expect(screen.getByTestId("appearance").textContent).toBe("nebula/none");
  expect(select.value).toBe("nebula");
  expect(select.disabled).toBe(false);
});
