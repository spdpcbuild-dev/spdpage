// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import useColumns from "./columns";
import useGrid from "./grid";

vi.mock("./context", () => ({ useAppearance: () => ({ active: true }) }));

const observers = [];
beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.unobserve = vi.fn();
        this.disconnect = vi.fn();
        observers.push(this);
      }
    },
  );
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(() => 430);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function width() {
    return Math.max(70, 25 + this.textContent.length * 8);
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function height() {
    return Number(this.dataset.height) || 68;
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function Numbers({ tick, value = "1234", standard = false }) {
  const ref = useGrid({ four: false, standard });
  return (
    <div data-tick={tick}>
      <div ref={ref} className="service-container" data-testid="numbers">
        {[value, "12", "23", "34"].map((item, index) => (
          <div className="service-block" key={index}>
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function Sections({ tick, count = 2, layout = true }) {
  const ref = useColumns(layout);
  return (
    <div data-tick={tick}>
      <div ref={ref} className="sp-sections" data-testid="sections">
        {Array.from({ length: count }, (_, index) => (
          <section className="sp-section" data-height={100 + index * 10} key={index}>
            {tick}
          </section>
        ))}
      </div>
    </div>
  );
}

it("does not rebuild a number grid when polling rerenders its parent with the same data", async () => {
  const { rerender } = render(<Numbers tick={0} />);
  const grid = screen.getByTestId("numbers");
  const template = grid.style.gridTemplateColumns;
  expect(template).toBe("repeat(4, minmax(0, 1fr))");
  expect(grid).toHaveAttribute("data-sp-counters");

  const records = [];
  const observer = new MutationObserver((items) => records.push(...items));
  observer.observe(grid, { attributes: true, attributeFilter: ["style"], subtree: true });
  await act(async () => {
    rerender(<Numbers tick={1} />);
    rerender(<Numbers tick={2} />);
    await Promise.resolve();
  });

  expect(observers).toHaveLength(1);
  expect(observers[0].disconnect).not.toHaveBeenCalled();
  expect(grid.style.gridTemplateColumns).toBe(template);
  expect(records).toHaveLength(0);
  observer.disconnect();
});

it("measures a changed value without putting the visible grid into a temporary min-content layout", async () => {
  const { rerender } = render(<Numbers tick={0} />);
  const grid = screen.getByTestId("numbers");
  const records = [];
  const observer = new MutationObserver((items) => records.push(...items));
  observer.observe(grid, { attributes: true, attributeFilter: ["style"], attributeOldValue: true });
  rerender(<Numbers tick={1} value={"long value ".repeat(5)} />);
  await waitFor(() => expect(grid.style.gridTemplateColumns).toBe("repeat(1, minmax(0, 1fr))"));
  expect(records.some(({ oldValue }) => oldValue?.includes("min-content"))).toBe(false);
  expect(observers).toHaveLength(1);
  observer.disconnect();
});

it("does not resize standard counter columns when labels or values become long", async () => {
  const { rerender } = render(<Numbers tick={0} standard />);
  const grid = screen.getByTestId("numbers");
  expect(grid.getAttribute("data-sp-balanced")).toBe("standard");
  expect(grid.style.gridTemplateColumns).toBe("repeat(4, minmax(0, 1fr))");
  rerender(<Numbers tick={1} standard value={"long value ".repeat(10)} />);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 40));
  });
  expect(grid.style.gridTemplateColumns).toBe("repeat(4, minmax(0, 1fr))");
  expect([...grid.children].every((block) => block.style.gridColumn === "")).toBe(true);
});

it("restores the original compact flex layout for widgets that replace a loading counter with custom content", async () => {
  function Mixed({ loading }) {
    const ref = useGrid({ standard: true });
    return (
      <div>
        <div ref={ref} className="service-container" data-testid="mixed">
          {loading ? <div className="service-block">Loading</div> : <div className="custom-widget-row">Ready</div>}
        </div>
      </div>
    );
  }
  const { rerender } = render(<Mixed loading />);
  const grid = screen.getByTestId("mixed");
  expect(grid.getAttribute("data-sp-balanced")).toBe("standard");
  expect(grid).toHaveAttribute("data-sp-counters");
  rerender(<Mixed loading={false} />);
  await waitFor(() => expect(grid.style.display).toBe(""));
  expect(grid.hasAttribute("data-sp-balanced")).toBe(false);
  expect(grid).not.toHaveAttribute("data-sp-counters");
});

it("retains masonry spans on data refresh and observes new sections instead of resetting the whole grid", async () => {
  const { rerender } = render(<Sections tick={0} />);
  const grid = screen.getByTestId("sections");
  const first = grid.firstElementChild;
  expect(grid.style.gridAutoRows).toBe("1px");
  expect(first.style.gridRowEnd).toBe("span 114");
  const records = [];
  const observer = new MutationObserver((items) => records.push(...items));
  observer.observe(grid, { attributes: true, attributeFilter: ["style"], subtree: true });
  await act(async () => {
    rerender(<Sections tick={1} />);
    await Promise.resolve();
  });
  expect(records).toHaveLength(0);
  expect(observers).toHaveLength(1);
  expect(observers[0].disconnect).not.toHaveBeenCalled();

  rerender(<Sections tick={2} count={3} />);
  await waitFor(() => expect(grid.lastElementChild.style.gridRowEnd).toBe("span 134"));
  expect(observers[0].observe).toHaveBeenCalledWith(grid.lastElementChild);
  expect(first.style.gridRowEnd).toBe("span 114");
  expect(grid.style.gridAutoRows).toBe("1px");
  observer.disconnect();

  rerender(<Sections tick={3} count={3} layout={false} />);
  expect(grid.style.gridAutoRows).toBe("");
  expect(first.style.gridRowEnd).toBe("");
  expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
});
