// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EditorContext } from "../editor-context";
import { LanguageContext } from "../text";
import { BookmarkTools, useBookmarkControls } from "./bookmark-controls";
import { LinksMenu } from "./links";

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
  it("reveals private comments only on Ctrl + left click, without following the link", () => {
    show("open");
    const link = screen.getByRole("link");
    const comment = () => screen.queryByText("192.0.2.1:8080");
    fireEvent.pointerEnter(link);
    fireEvent.focus(link);
    expect(comment()).toBeNull();
    expect(fireEvent.click(link, { ctrlKey: true, button: 0 })).toBe(false);
    expect(comment()).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(comment()).toBeNull();
    fireEvent.click(link, { ctrlKey: true });
    fireEvent.pointerDown(document.body);
    expect(comment()).toBeNull();
  });
  it("opens the existing full editor for the exact link", () => {
    const edit = vi.fn();
    show("open", edit);
    fireEvent.click(screen.getByRole("button", { name: /Edit Photos/i }));
    expect(edit).toHaveBeenCalledWith("Media", "Photos", bookmark.href);
  });
  it.each([false, true])("keeps the managed hint inside the edit control and toggles the gear (icons %s)", (icons) => {
    const edit = vi.fn();
    const [group] = data.bookmarks;
    const manual = { name: "Radio", href: "https://radio.example.test" };
    const managed = { bookmarks: [{ ...group, items: [{ ...group.items[0], managed: true }] }] };
    render(
      <LanguageContext.Provider value="pl">
        <EditorContext.Provider value={{ access: "open", openBookmark: edit, data: managed }}>
          <LinksMenu groups={[{ name: group.name, bookmarks: [bookmark, manual] }]} icons={icons} />
        </EditorContext.Provider>
      </LanguageContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Menu Zakładek" }));
    const gear = screen.getByRole("button", { name: "Edytuj zakładki", pressed: false });
    expect(screen.queryByTitle("Zarządzana automatycznie")).toBeNull();
    fireEvent.click(gear);
    expect(gear.getAttribute("aria-pressed")).toBe("true");
    const pencil = screen.getByRole("button", { name: "Edytuj Photos" });
    expect(screen.getByTitle("Zarządzana automatycznie")).toBe(pencil);
    expect(pencil.dataset.managed).toBe("true");
    expect(screen.getByRole("button", { name: "Edytuj Radio" }).hasAttribute("data-managed")).toBe(false);
    expect(screen.queryByText("Zarządzana automatycznie")).toBeNull();
    fireEvent.click(pencil);
    expect(edit).toHaveBeenCalledWith("Media", "Photos", bookmark.href);
    fireEvent.click(gear);
    expect(gear.getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByTitle("Zarządzana automatycznie")).toBeNull();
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
