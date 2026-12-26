// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EditorContext } from "../editor-context";
import { BookmarkTools, useBookmarkControls } from "./bookmark-controls";

const bookmark = { name: "Photos", href: "https://photos.example.test" };
const data = {
  bookmarks: [
    {
      name: "Media",
      items: [
        {
          name: bookmark.name,
          main: {
            href: bookmark.href,
            comment: "192.0.2.1:8080",
          },
        },
      ],
    },
  ],
};
function Example() {
  const controls = useBookmarkControls(bookmark, "Media");
  return (
    <>
      <a href={bookmark.href} {...controls.handlers}>
        Photos
      </a>
      <BookmarkTools bookmark={bookmark} controls={controls} editing />
    </>
  );
}
const show = (access, openBookmark = vi.fn()) =>
  render(
    <EditorContext.Provider value={{ access, openBookmark, data }}>
      <Example />
    </EditorContext.Provider>,
  );

afterEach(() => vi.useRealTimers());
describe("protected bookmark controls", () => {
  it("does not display cached private comments or editor controls while locked", () => {
    show("locked");
    expect(screen.queryByText("192.0.2.1:8080")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
  it("opens the existing full editor for the exact link", () => {
    const edit = vi.fn();
    show("open", edit);
    expect(screen.getByText("192.0.2.1:8080")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Edit Photos/i }));
    expect(edit).toHaveBeenCalledWith("Media", "Photos", bookmark.href);
  });
  it("preserves normal context menus and opens the full editor on a held touch", () => {
    vi.useFakeTimers();
    const edit = vi.fn();
    show("open", edit);
    const link = screen.getByRole("link");
    expect(fireEvent.contextMenu(link)).toBe(true);
    const down = new Event("pointerdown", { bubbles: true, cancelable: true });
    Object.defineProperties(down, { pointerType: { value: "touch" }, clientX: { value: 5 }, clientY: { value: 5 } });
    fireEvent(link, down);
    act(() => vi.advanceTimersByTime(600));
    expect(edit).toHaveBeenCalledWith("Media", "Photos", bookmark.href);
    expect(fireEvent.click(link)).toBe(false);
  });
});
