// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { EditorContext } from "../editor-context";
import { starting } from "../own-theme";
import { LanguageContext } from "../text";

import AutoBackup from "./auto-backup";
import { SaveRow } from "./fields";
import ThemeForm from "./theme-form";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "en" } }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each(["en", "pl", "de", "es", "fr", "it"])("keeps the existing two-click deletion in %s", (language) => {
  const remove = vi.fn();
  const { container } = render(
    <LanguageContext.Provider value={language}>
      <SaveRow busy={false} onDelete={remove} />
    </LanguageContext.Provider>,
  );
  const button = container.querySelector("button[type=button]");
  const label = button.textContent;
  expect(button).not.toHaveClass("sp-confirm-delete");
  fireEvent.click(button);
  expect(button).toHaveClass("sp-confirm-delete");
  expect(button.textContent).not.toBe(label);
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(remove).toHaveBeenCalledTimes(1);
});

it("arms only the selected automatic backup without changing first-click behavior", async () => {
  const files = ["a.zip", "b.zip"].map((name) => ({ name, size: 1024, time: "2027-01-02T00:00:00Z" }));
  const settings = { on: false, every: "day", weekday: 1, hour: 1, keep: 3, password: "" };
  const fetchMock = vi.fn(async (_url, options) => ({
    ok: true,
    json: async () => ({ settings, files: options?.method === "DELETE" ? [files[1]] : files }),
  }));
  vi.stubGlobal("fetch", fetchMock);
  render(<AutoBackup onSave={vi.fn()} onRestore={vi.fn()} />);
  const first = await screen.findByRole("button", { name: "Delete: a.zip" });
  const second = screen.getByRole("button", { name: "Delete: b.zip" });
  expect(first).not.toHaveClass("sp-confirm-delete");
  fireEvent.click(first);
  expect(first).toHaveClass("sp-confirm-delete");
  expect(second).not.toHaveClass("sp-confirm-delete");
  expect(fetchMock).toHaveBeenCalledTimes(1);
  fireEvent.click(first);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(fetchMock.mock.calls[1][1].method).toBe("DELETE");
});

it("arms custom-theme deletion in the same button", () => {
  const send = vi.fn().mockResolvedValue(null);
  const appearance = {
    appearance: { theme: "custom", wallpaper: "theme" },
    themes: [
      { id: "orbit", name: "Orbit" },
      { id: "custom", name: "Custom", own: starting },
    ],
    uploads: [],
    change: vi.fn(),
    saveOnly: vi.fn(),
    setDraft: vi.fn(),
  };
  render(
    <AppearanceContext.Provider value={appearance}>
      <EditorContext.Provider value={{ send, busy: false }}>
        <ThemeForm />
      </EditorContext.Provider>
    </AppearanceContext.Provider>,
  );
  const button = screen.getByRole("button", { name: "Delete" });
  expect(button).not.toHaveClass("sp-confirm-delete");
  fireEvent.click(button);
  expect(button).toHaveClass("sp-confirm-delete");
  expect(button).toHaveTextContent("Really delete?");
  expect(send).not.toHaveBeenCalled();
});
