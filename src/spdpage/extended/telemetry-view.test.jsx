// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { LanguageContext } from "../text";

import { plainWidget } from "./index";
import OpsDetails from "./ops-view";

const { useExtended } = vi.hoisted(() => ({ useExtended: vi.fn() }));
vi.mock("./use-extended", async (load) => ({ ...(await load()), useExtended }));
it("shows APC voltage and rated power using the shared view without fabricating a chart", () => {
  useExtended.mockReturnValue({
    sections: [
      {
        id: "ups",
        rows: [
          {
            id: "ups",
            kind: "ups",
            status: "online",
            fields: [
              { label: "inputVoltage", value: 230, unit: "volts" },
              { label: "nominalPower", value: 600, unit: "watts" },
            ],
          },
        ],
      },
    ],
  });
  render(
    <LanguageContext.Provider value="pl">
      <OpsDetails widget={{ type: "apcups", opsDetails: "inputVoltage,nominalPower" }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText(/Napięcie wejściowe:.*230.*V.*Moc znamionowa:.*600.*W/)).toBeInTheDocument();
  expect(screen.queryByRole("img")).toBeNull();
});
it("suppresses Frigate recent event content in extended mode, preserves explicit compact setting", () => {
  expect(plainWidget({ type: "frigate", extended: true, enableRecentEvents: true }).enableRecentEvents).toBe(false);
  expect(plainWidget({ type: "frigate", extended: false, enableRecentEvents: true }).enableRecentEvents).toBe(true);
});
