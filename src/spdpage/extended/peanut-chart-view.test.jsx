// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { AppearanceContext } from "../context";
import PeanutCharts from "./peanut-chart-view";

it("shows seconds for live UPS readings and follows the selected clock format", () => {
  const first = new Date(2027, 0, 1, 13, 30, 0).getTime();
  render(
    <AppearanceContext.Provider value={{ active: true, appearance: { clock: 24 } }}>
      <PeanutCharts
        samples={[
          { at: first, values: { "ups.load": 21 } },
          { at: first + 2000, values: { "ups.load": 24 } },
        ]}
        charts={["ups.load"]}
        language="pl"
        interval={2000}
      />
    </AppearanceContext.Provider>,
  );
  expect(screen.getByText("13:30:00 – 13:30:02")).toBeTruthy();
});
