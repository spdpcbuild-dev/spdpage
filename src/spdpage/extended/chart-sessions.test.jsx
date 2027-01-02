// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { ChartSessionsProvider, useChartSession } from "./chart-sessions";

const initial = Object.freeze([]);
function Chart({ name, source = "A" }) {
  const { value, set } = useChartSession("metrics:0", source, initial);
  return (
    <button type="button" onClick={() => set((old) => [...old, 1])}>
      {name}: {value.length}
    </button>
  );
}

it("shares observations with a reopened preview without leaking to a changed connection", () => {
  const view = (open, source = "A") => (
    <ChartSessionsProvider>
      <Chart name="collector" source={source} />
      {open && <Chart name="preview" source={source} />}
    </ChartSessionsProvider>
  );
  const { rerender } = render(view(false));
  fireEvent.click(screen.getByRole("button", { name: "collector: 0" }));
  rerender(view(true));
  expect(screen.getByRole("button", { name: "preview: 1" })).toBeTruthy();
  rerender(view(false));
  fireEvent.click(screen.getByRole("button", { name: "collector: 1" }));
  rerender(view(true));
  expect(screen.getByRole("button", { name: "preview: 2" })).toBeTruthy();
  rerender(view(true, "B"));
  expect(screen.getByRole("button", { name: "preview: 0" })).toBeTruthy();
});
