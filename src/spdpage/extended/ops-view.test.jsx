// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { LanguageContext } from "../text";

import OpsDetails from "./ops-view";

const { useExtended } = vi.hoisted(() => ({ useExtended: vi.fn() }));
vi.mock("./use-extended", () => ({ useExtended, Problem: () => null }));
it("shows anonymous translated monitor rows and charts only reported samples", () => {
  useExtended.mockReturnValue({
    sections: [
      {
        id: "monitors",
        rows: [
          {
            id: 0,
            kind: "monitor",
            fields: [{ label: "uptime1", value: 100, unit: "percent" }],
            status: "up",
            samples: [
              { at: 1000, value: 0 },
              { at: 2000, value: 20 },
            ],
            logs: [],
          },
          { id: 1, kind: "monitor", fields: [], logs: [] },
        ],
      },
    ],
  });
  render(
    <LanguageContext.Provider value="pl">
      <OpsDetails widget={{ type: "uptimerobot", opsDetails: "response" }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Monitor 1")).toBeInTheDocument();
  expect(screen.getByText(/Dostępność \(1 dzień\)/)).toBeInTheDocument();
  expect(screen.getAllByRole("img")).toHaveLength(1);
  expect(screen.getByRole("img", { name: "Monitor 1 · Pomiary czasu odpowiedzi" })).toBeInTheDocument();
});
