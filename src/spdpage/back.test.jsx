// @vitest-environment jsdom

import { act, render } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import useBack from "./back";

const later = (time = 200) =>
  act(
    () =>
      new Promise((resolve) => {
        setTimeout(resolve, time);
      }),
  );
const pressBack = async () => {
  window.history.back();
  await later();
};

function Level({ depth, leave }) {
  useBack(depth, leave);
  return null;
}

beforeEach(() => later());

it("goes one level back with each press", async () => {
  const leave = vi.fn();
  const { rerender } = render(<Level depth={2} leave={leave} />);
  await later();
  expect(window.history.state.spDepth).toBe(2);

  await pressBack();
  expect(leave).toHaveBeenCalledTimes(1);
  rerender(<Level depth={1} leave={leave} />);
  await later();
  expect(window.history.state.spDepth).toBe(1);

  await pressBack();
  expect(leave).toHaveBeenCalledTimes(2);
  rerender(<Level depth={0} leave={leave} />);
  await later();
  expect(window.history.state.spDepth).toBe(0);
});

it("takes the entry away when a level closes in another way", async () => {
  const leave = vi.fn();
  const { unmount } = render(<Level depth={3} leave={leave} />);
  await later();
  expect(window.history.state.spDepth).toBe(3);
  unmount();
  await later();
  expect(window.history.state.spDepth).toBe(0);
  expect(leave).not.toHaveBeenCalled();
});

it("leaves what was opened last", async () => {
  const panel = vi.fn();
  const menu = vi.fn();
  const view = (open) => (
    <>
      <Level depth={open} leave={menu} />
      <Level depth={1} leave={panel} />
    </>
  );
  const { rerender } = render(view(0));
  await later();
  rerender(view(1));
  await later();
  await pressBack();
  expect(menu).toHaveBeenCalledTimes(1);
  expect(panel).not.toHaveBeenCalled();
});

it("keeps a level that does not want to close", async () => {
  render(<Level depth={1} leave={() => {}} />);
  await later();
  await pressBack();
  expect(window.history.state.spDepth).toBe(1);
});

it("does not stop an address that is being opened as a menu closes", async () => {
  const go = vi.spyOn(window.history, "go");
  const { rerender } = render(<Level depth={1} leave={() => {}} />);
  await later();
  window.dispatchEvent(new Event("beforeunload"));
  rerender(<Level depth={0} leave={() => {}} />);
  await later();
  expect(go).not.toHaveBeenCalled();

  // Back on the page, the entry goes away.
  window.dispatchEvent(new Event("pageshow"));
  await later();
  expect(go).toHaveBeenCalledWith(-1);
  expect(window.history.state.spDepth).toBe(0);
  go.mockRestore();
});
