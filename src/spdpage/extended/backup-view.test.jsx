// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { LanguageContext } from "../text";
import BackupDetails from "./backup-view";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({ t: (key, { value } = {}) => `${key}:${value}` }) }));
vi.mock("./use-extended", () => ({
  useExtended: () => ({
    jobs: [
      { id: 1, name: "plan1", state: "success", last: "2026-12-31T12:00:00Z", stored: 0 },
      { id: 2, name: "plan2", state: "error" },
    ],
    history: [{ id: 3, name: "backup", state: "success" }],
  }),
  Problem: () => null,
}));
it("shows configured rows and Polish labels, excludes disabled history and sizes", () => {
  render(
    <LanguageContext.Provider value="pl">
      <BackupDetails widget={{ type: "backrest", showCount: 1, backupHistory: false, backupSizes: false }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Zadania kopii")).toBeTruthy();
  expect(screen.getByText("plan1")).toBeTruthy();
  expect(screen.getByText("Udane")).toBeTruthy();
  expect(screen.queryByText("plan2")).toBeNull();
  expect(screen.queryByText("Ostatnie operacje")).toBeNull();
  expect(screen.queryByText(/Zapisano/)).toBeNull();
});
