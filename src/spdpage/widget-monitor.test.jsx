// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import WidgetHealth from "./components/widget-health";
import { useReadTimes, useWidgetMonitor, useWidgetSnapshot } from "./widget-monitor";
vi.mock("./text", () => ({ default: () => Object.assign((key) => key, { language: "en" }) }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
describe("diagnostic widget read lifecycle", () => {
  it("keeps age through failure and refreshes on identical accepted response", () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(1000);
    const { result } = renderHook(() => useReadTimes(["containers"]));
    expect(result.current.lastSuccess).toBeNull();
    act(() => result.current.record("containers", Array.isArray)([]));
    expect(result.current.lastSuccess).toBe(1000);
    clock.mockReturnValue(2000);
    act(() => result.current.record("containers", Array.isArray)({ error: "private" }));
    expect(result.current.lastSuccess).toBe(1000);
    act(() => result.current.record("containers", Array.isArray)([]));
    expect(result.current.lastSuccess).toBe(2000);
  });
  it("requires all Kubernetes responses and clears on remount", () => {
    const { result, unmount } = renderHook(() => useReadTimes(["applications", "services", "namespaces"]));
    act(() => result.current.record("applications", Number.isFinite)(0));
    expect(result.current.lastSuccess).toBeNull();
    act(() => {
      result.current.record("services", Number.isFinite)(0);
      result.current.record("namespaces", Number.isFinite)(0);
    });
    expect(Number.isFinite(result.current.lastSuccess)).toBe(true);
    unmount();
    expect(renderHook(() => useReadTimes(["applications"]).lastSuccess).result.current).toBeNull();
  });
  it("only keeps mounted widget records and reports recovery", () => {
    const { result, rerender, unmount } = renderHook(
      ({ state }) => {
        useWidgetMonitor("PSN", state, 123);
        return useWidgetSnapshot();
      },
      { initialProps: { state: "down" } },
    );
    expect(result.current[0]).toEqual({ type: "PSN", state: "down", lastSuccess: 123 });
    rerender({ state: "ok" });
    expect(result.current[0].state).toBe("ok");
    unmount();
    expect(renderHook(useWidgetSnapshot).result.current).toEqual([]);
  });
  it("opens description and closes with Escape", () => {
    render(<WidgetHealth state="down" lastSuccess={null} message />);
    const button = screen.getByRole("button", { name: "diagWidgetState: diag_down" });
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("diagNever")).toBeTruthy();
    fireEvent.keyDown(button, { key: "Escape" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });
});
