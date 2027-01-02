// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import useMovePanel from "./move-panel";

const editor = "spdpage-editor-side";
const settings = "spdpage-settings-side";
const remember = (key, box) => localStorage.setItem(`${key}-window`, JSON.stringify(box));
const remembered = (key) => JSON.parse(localStorage.getItem(`${key}-window`));
const saved = { left: 80, top: 100, width: 650, height: 450, floating: true };

function Panel({ name, open = true }) {
  const ref = useRef(null);
  const position = useMovePanel(ref, open, name);
  if (!open) return null;
  return (
    <aside ref={ref} data-testid={name} {...position.look}>
      <div data-testid={`${name}-head`} onPointerDown={position.onPointerDown} />
      {position.floating && (
        <>
          <button type="button" onClick={position.dock}>
            Dock
          </button>
          {["l", "r", "b", "lb", "rb"].map((edge) => (
            <i key={edge} data-testid={`${name}-${edge}`} onPointerDown={position.resize(edge)} />
          ))}
        </>
      )}
    </aside>
  );
}

const frame = (name) => screen.getByTestId(name);
const get = (name, property) => frame(name).style.getPropertyValue(`--sp-${property}`);
const drag = (target, x, y, dx, dy) => {
  fireEvent.pointerDown(screen.getByTestId(target), { button: 0, clientX: x, clientY: y });
  fireEvent.pointerMove(window, { clientX: x + dx, clientY: y + dy });
  fireEvent.pointerUp(window);
};
const viewport = (width, height) => {
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal("innerHeight", height);
  act(() => window.dispatchEvent(new Event("resize")));
};

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("PointerEvent", MouseEvent);
  viewport(1600, 1000);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("floating editor and settings geometry", () => {
  it.each([editor, settings])("resizes independently and restores %s after closing and remounting", (name) => {
    remember(name, saved);
    const { rerender, unmount } = render(<Panel name={name} />);
    drag(`${name}-rb`, 730, 550, 120, 100);
    expect(remembered(name)).toEqual({ ...saved, width: 770, height: 550 });
    drag(`${name}-lb`, 80, 650, 50, -30);
    expect(remembered(name)).toEqual({ ...saved, left: 130, width: 720, height: 520 });
    rerender(<Panel name={name} open={false} />);
    rerender(<Panel name={name} />);
    expect(get(name, "panel-w")).toBe("720px");
    expect(get(name, "panel-h")).toBe("520px");
    unmount();
    render(<Panel name={name} />);
    expect(frame(name).dataset.side).toBe("none");
    expect(get(name, "left")).toBe("130px");
    expect(get(name, "top")).toBe("100px");
  });

  it("remembers a moved window without changing the other panel or docked side", () => {
    remember(editor, saved);
    remember(settings, { ...saved, left: 250 });
    render(
      <>
        <Panel name={editor} />
        <Panel name={settings} />
      </>,
    );
    vi.spyOn(frame(editor), "getBoundingClientRect").mockReturnValue(saved);
    drag(`${editor}-head`, 130, 120, 90, 60);
    expect(remembered(editor)).toEqual({ ...saved, left: 170, top: 160 });
    expect(remembered(settings)).toEqual({ ...saved, left: 250 });
    fireEvent.click(frame(editor).querySelector("button"));
    expect(frame(editor).dataset.side).toBe("right");
    expect(remembered(editor).floating).toBe(false);
    expect(frame(settings).dataset.side).toBe("none");
  });

  it.each([editor, settings])("uses the wider dock preview only for %s and cleans it", (name) => {
    remember(name, saved);
    render(<Panel name={name} />);
    vi.spyOn(frame(name), "getBoundingClientRect").mockReturnValue(saved);
    const head = screen.getByTestId(`${name}-head`);
    const root = document.documentElement;
    fireEvent.pointerDown(head, { button: 0, clientX: 130, clientY: 120 });
    fireEvent.pointerMove(window, { clientX: 10, clientY: 150 });
    expect(root.dataset.spSnap).toBe("left");
    expect(root.dataset.spSnapEditor).toBe(name === editor ? "true" : undefined);
    fireEvent.pointerMove(window, { clientX: 800, clientY: 150 });
    expect(root.dataset.spSnap).toBeUndefined();
    expect(root.dataset.spSnapEditor).toBeUndefined();
    fireEvent.pointerMove(window, { clientX: 1590, clientY: 150 });
    expect(root.dataset.spSnap).toBe("right");
    fireEvent.pointerUp(window);
    expect(root.dataset.spSnap).toBeUndefined();
    expect(root.dataset.spSnapEditor).toBeUndefined();
    expect(frame(name).dataset.side).toBe("right");
  });

  it("fits a smaller desktop and restores the original size on return", () => {
    const large = { ...saved, left: 600, top: 400, width: 900, height: 550 };
    remember(settings, large);
    render(<Panel name={settings} />);
    viewport(800, 600);
    expect(get(settings, "panel-w")).toBe("776px");
    expect(get(settings, "left")).toBe("12px");
    expect(get(settings, "top")).toBe("38px");
    expect(remembered(settings)).toEqual(large);
    viewport(1600, 1000);
    expect(get(settings, "panel-w")).toBe("900px");
    expect(get(settings, "left")).toBe("600px");
  });

  it("leaves phone panels docked without resize handles or touching desktop geometry", () => {
    remember(editor, saved);
    remember(settings, { ...saved, left: 250 });
    localStorage.setItem(editor, "left");
    viewport(390, 844);
    render(
      <>
        <Panel name={editor} />
        <Panel name={settings} />
      </>,
    );
    expect(frame(editor).dataset.side).toBe("left");
    expect(frame(settings).dataset.side).toBe("right");
    expect(screen.queryByTestId(`${editor}-rb`)).toBeNull();
    expect(screen.queryByTestId(`${settings}-rb`)).toBeNull();
    drag(`${editor}-head`, 50, 20, 200, 400);
    expect(remembered(editor)).toEqual(saved);
    expect(remembered(settings)).toEqual({ ...saved, left: 250 });
    viewport(1600, 1000);
    expect(frame(editor).dataset.side).toBe("none");
    expect(frame(settings).dataset.side).toBe("none");
  });

  it("ignores invalid stored geometry", () => {
    remember(editor, { ...saved, width: "infinite" });
    render(<Panel name={editor} />);
    expect(frame(editor).dataset.side).toBe("right");
  });
});
