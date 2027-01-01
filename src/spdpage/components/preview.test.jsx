// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { PREVIEW, usePreview } from "./preview";

const look = vi.hoisted(() => ({ preview: "click", uptime: "show", updates: "show" }));
const editor = vi.hoisted(() => ({ editing: false }));
const widgets = vi.hoisted(() => []);
vi.mock("../text", () => ({ default: () => Object.assign((key) => key, { language: "en" }) }));
vi.mock("../context", () => ({ useAppearance: () => ({ active: true, appearance: look }) }));
vi.mock("../editor-context", () => ({ useEditor: () => editor }));
vi.mock("components/resolvedicon", () => ({ default: () => null }));
vi.mock("components/services/widget", () => ({
  default: function Widget({ widget }) {
    widgets.push(widget);
    return <p>whole {widget.type}</p>;
  },
}));
const minute = 60_000;
vi.mock("swr", () => ({
  default: () => ({
    data: {
      uptime: {
        beats: [
          [0, 1, 5],
          [minute, 0, null],
        ],
        day: 99.2,
        week: null,
        hours: [[0, 1]],
        days: [[0, 3]],
        breaks: [[0, 12 * minute]],
      },
      update: { from: "1.0", to: "1.1", link: "https://example.com/" },
    },
  }),
}));

function Tile({ extended = false, type = "radarr", mixed = false } = {}) {
  const service = {
    name: "Films",
    href: "http://films/",
    widgets: [{ index: 0, type, extended, showCount: 7 }, ...(mixed ? [{ index: 1, type: "customapi" }] : [])],
  };
  const { card, parts, short } = usePreview({ service, groupName: "Media", on: true });
  return (
    <div data-testid="card" data-short={short} {...card}>
      <a href="#films">Films</a>
      <span>words</span>
      {parts}
    </div>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  Object.assign(look, { preview: "click" });
  editor.editing = false;
  widgets.length = 0;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("opens by a click beside the links and closes with Escape or a press elsewhere", () => {
  render(<Tile />);
  fireEvent.click(screen.getByText("Films"));
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByText("words"));
  const window_ = screen.getByRole("dialog", { name: "Films" });
  expect(window_.textContent).toContain("whole radarr");
  expect(window_.textContent).toContain("uptime_down");
  expect(window_.textContent).toContain("99.2%");
  expect(window_.textContent).toContain("newerVersion 1.1");
  expect(window_.textContent).toContain("newsBreak 12 min");
  expect(widgets.at(-1).extended).toBe(true);
  expect(widgets.at(-1).showCount).toBe(7);
  // A press inside keeps it; it is not a click on the tile either.
  fireEvent.pointerDown(screen.getByText("versionNow: 1.0"));
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "preview: Films" }));
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("opens by pointing only after a moment, and not for a finger", () => {
  look.preview = "hover";
  render(<Tile />);
  const card = screen.getByTestId("card");
  const enter = (pointerType) => {
    const event = new MouseEvent("pointerover", { bubbles: true });
    Object.defineProperty(event, "pointerType", { value: pointerType });
    fireEvent(card, event);
  };
  enter("touch");
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.queryByRole("dialog")).toBeNull();
  enter("mouse");
  act(() => vi.advanceTimersByTime(300));
  expect(screen.queryByRole("dialog")).toBeNull();
  act(() => vi.advanceTimersByTime(300));
  expect(screen.getByRole("dialog")).toBeTruthy();
  fireEvent.pointerMove(document.body);
  act(() => vi.advanceTimersByTime(400));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("leaves the tile alone when it is switched off or the page is edited", () => {
  look.preview = "off";
  const { rerender } = render(<Tile />);
  expect(screen.getByTestId("card").dataset.short).toBe("false");
  look.preview = "click";
  editor.editing = true;
  rerender(<Tile />);
  fireEvent.click(screen.getByText("words"));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("does not offer or open a preview for a permanently expanded widget", () => {
  const { rerender } = render(<Tile />);
  fireEvent.click(screen.getByText("words"));
  expect(screen.getByRole("dialog")).toBeTruthy();
  rerender(<Tile extended />);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("button", { name: "preview: Films" })).toBeNull();
  expect(screen.getByTestId("card").dataset.short).toBe("false");
  fireEvent.click(screen.getByText("words"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByRole("link", { name: "Films" })).toHaveAttribute("href", "#films");
  look.preview = "hover";
  rerender(<Tile extended />);
  fireEvent.pointerEnter(screen.getByTestId("card"), { pointerType: "mouse" });
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("never opens a compact-only widget by click, hover, notification or shortcut", () => {
  look.preview = "hover";
  render(<Tile type="customapi" />);
  expect(screen.getByTestId("card").dataset.short).toBe("false");
  expect(screen.queryByRole("button", { name: "preview: Films" })).toBeNull();
  fireEvent.click(screen.getByText("words"));
  fireEvent.pointerEnter(screen.getByTestId("card"), { pointerType: "mouse" });
  act(() => vi.advanceTimersByTime(1000));
  act(() => window.dispatchEvent(new CustomEvent(PREVIEW, { detail: { group: "Media", name: "Films" } })));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByRole("link", { name: "Films" })).toHaveAttribute("href", "#films");
});

it("shows only actual details in a mixed tile; existing list widgets remain eligible", () => {
  const { rerender } = render(<Tile mixed />);
  fireEvent.click(screen.getByText("words"));
  expect(screen.getByRole("dialog")).toHaveTextContent("whole radarr");
  expect(screen.getByRole("dialog")).not.toHaveTextContent("whole customapi");
  fireEvent.keyDown(document, { key: "Escape" });
  rerender(<Tile type="dozzle" />);
  fireEvent.click(screen.getByText("words"));
  expect(screen.getByRole("dialog")).toHaveTextContent("whole dozzle");
});
