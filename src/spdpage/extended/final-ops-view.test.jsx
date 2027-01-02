// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { LanguageContext } from "../text";

import { opsFields, opsLabel } from "./ops-settings";
import OpsDetails from "./ops-view";

const { useExtended } = vi.hoisted(() => ({ useExtended: vi.fn() }));
vi.mock("./use-extended", () => ({ useExtended, Problem: () => null }));
it("shows anonymous translated Glances throughput using native shared rows", () => {
  useExtended.mockReturnValue({
    sections: [
      {
        id: "networkDetails",
        rows: [
          {
            id: 0,
            kind: "interface",
            fields: [
              { label: "rx", value: 0, unit: "byterate" },
              { label: "tx", value: 1, unit: "byterate" },
            ],
          },
        ],
      },
    ],
  });
  render(
    <LanguageContext.Provider value="pl">
      <OpsDetails widget={{ type: "glances", opsDetails: "networkDetails" }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Przepływność sieci")).toBeInTheDocument();
  expect(screen.getByText("Interfejs 1")).toBeInTheDocument();
  expect(screen.getByText(/Odbieranie:/)).toBeInTheDocument();
});
it("has translated options in all six supported GUI languages", () => {
  for (const lang of ["en", "pl", "de", "es", "fr", "it"])
    for (const type of ["pulse", "homebridge", "gotify", "glances"])
      for (const field of opsFields[type]) expect(opsLabel(field, lang)).not.toBe(field);
});
