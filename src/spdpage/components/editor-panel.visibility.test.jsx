// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AppearanceContext } from "../context";
import { defaults } from "../defaults";
import { EditorContext } from "../editor-context";
import EditorPanel from "./editor-panel";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ i18n: { language: "en" } }) }));
vi.mock("components/resolvedicon", () => ({ default: () => <i /> }));
afterEach(cleanup);

const show = (hideOnHome, kind = "services") => {
  const run = vi.fn(async () => true);
  const entry = { name: "Media", path: [0], group: true, items: [] };
  const db = { layout: { Media: { hideOnHome } }, services: [entry], bookmarks: [] };
  render(
    <AppearanceContext.Provider value={{ appearance: defaults }}>
      <EditorContext.Provider
        value={{ view: { page: "group", entry, kind }, open: true, access: "open", data: db, run, go: vi.fn() }}
      >
        <EditorPanel />
      </EditorContext.Provider>
    </AppearanceContext.Provider>,
  );
  return { run };
};

it("defaults visible and submits the actual hidden flag from section settings", async () => {
  const { run } = show(undefined);
  const toggle = screen.getByRole("switch", { name: "Hide on home page" });
  expect(toggle.getAttribute("aria-checked")).toBe("false");
  fireEvent.click(toggle);
  fireEvent.submit(toggle.closest("form"));
  await waitFor(() =>
    expect(run).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "rename",
        kind: "services",
        name: "Media",
        values: { hideOnHome: true },
      }),
    ),
  );
});

it("restores a hidden section from its settings independently of collapse", async () => {
  const { run } = show(true);
  const toggle = screen.getByRole("switch", { name: "Hide on home page" });
  expect(toggle.getAttribute("aria-checked")).toBe("true");
  fireEvent.click(toggle);
  fireEvent.submit(toggle.closest("form"));
  await waitFor(() =>
    expect(run).toHaveBeenCalledWith(
      expect.objectContaining({ values: { hideOnHome: false } }),
    ),
  );
});

it("does not offer home-section hiding for bookmarks", () => {
  show(true, "bookmarks");
  expect(screen.queryByRole("switch", { name: "Hide on home page" })).toBeNull();
});
