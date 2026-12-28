// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EditorContext } from "../editor-context";
import { LanguageContext } from "../text";
import { BookmarkTools, useBookmarkControls } from "./bookmark-controls";
import { LinksMenu, LinksRow } from "./links";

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
  it.each([false, true])(
    "keeps the managed hint inside the edit control and toggles the local switch (icons %s)",
    (icons) => {
      const edit = vi.fn();
      const [group] = data.bookmarks;
      const manual = { name: "Radio", href: "https://radio.example.test" };
      const managed = {
        bookmarks: [{ ...group, items: [{ ...group.items[0], managed: true }] }],
      };
      render(
        <LanguageContext.Provider value="pl">
          <EditorContext.Provider value={{ access: "open", openBookmark: edit, data: managed }}>
            <LinksMenu groups={[{ name: group.name, bookmarks: [bookmark, manual] }]} icons={icons} />
          </EditorContext.Provider>
        </LanguageContext.Provider>,
      );
      fireEvent.click(screen.getByRole("button", { name: "Menu Zakładek" }));
      const gear = screen.getByRole("switch", {
        name: "Edytuj zakładki",
        checked: false,
      });
      expect(screen.queryByTitle("Zarządzana automatycznie")).toBeNull();
      fireEvent.click(gear);
      expect(gear.getAttribute("aria-checked")).toBe("true");
      const pencil = screen.getByRole("button", { name: "Edytuj Photos" });
      expect(screen.getByTitle("Zarządzana automatycznie")).toBe(pencil);
      expect(pencil.dataset.managed).toBe("true");
      expect(screen.getByRole("button", { name: "Edytuj Radio" }).hasAttribute("data-managed")).toBe(false);
      expect(screen.queryByText("Zarządzana automatycznie")).toBeNull();
      fireEvent.click(pencil);
      expect(edit).toHaveBeenCalledWith("Media", "Photos", bookmark.href);
      fireEvent.click(gear);
      expect(gear.getAttribute("aria-checked")).toBe("false");
      expect(screen.queryByTitle("Zarządzana automatycznie")).toBeNull();
      expect(screen.getByText("Wyłączono tryb edycji zakładek")).toBeTruthy();
    },
  );
  it("announces enable persistently and disable for five seconds, cancelling the old timer", () => {
    vi.useFakeTimers();
    render(
      <LanguageContext.Provider value="pl">
        <EditorContext.Provider value={{ access: "open", data }}>
          <LinksMenu groups={[{ name: "Media", bookmarks: [bookmark] }]} />
        </EditorContext.Provider>
      </LanguageContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Menu Zakładek" }));
    const toggle = screen.getByRole("switch", { name: "Edytuj zakładki" });
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(toggle);
    expect(screen.getByRole("status").textContent).toBe("Włączono tryb edycji zakładek");
    act(() => vi.advanceTimersByTime(6000));
    expect(screen.getByRole("status").textContent).toBe("Włączono tryb edycji zakładek");
    fireEvent.click(toggle);
    expect(screen.getByRole("status").textContent).toBe("Wyłączono tryb edycji zakładek");
    expect(screen.queryByRole("button", { name: "Edytuj Photos" })).toBeNull();
    act(() => vi.advanceTimersByTime(3000));
    fireEvent.click(toggle);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole("status").textContent).toBe("Włączono tryb edycji zakładek");
    fireEvent.click(toggle);
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.getByRole("status")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole("status")).toBeNull();
  });
  it("keeps each group dropdown's edit state independent", () => {
    render(
      <EditorContext.Provider value={{ access: "open", data }}>
        <LinksRow
          groups={[
            { name: "Media", bookmarks: [bookmark] },
            {
              name: "Other",
              bookmarks: [{ name: "Radio", href: "https://radio.example.test" }],
            },
          ]}
          view="large"
        />
      </EditorContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Media/ }));
    fireEvent.click(screen.getByRole("switch", { name: "Edit bookmarks" }));
    expect(screen.getByRole("button", { name: "Edit Photos" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Other/ }));
    expect(screen.getByRole("switch", { name: "Edit bookmarks" }).getAttribute("aria-checked")).toBe("false");
    expect(screen.queryByRole("button", { name: "Edit Radio" })).toBeNull();
  });
  it("preserves normal context menus and opens the full editor on a held touch", () => {
    vi.useFakeTimers();
    const edit = vi.fn();
    show("open", edit);
    const link = screen.getByRole("link");
    expect(fireEvent.contextMenu(link)).toBe(true);
    const down = new Event("pointerdown", { bubbles: true, cancelable: true });
    Object.defineProperties(down, {
      pointerType: { value: "touch" },
      clientX: { value: 5 },
      clientY: { value: 5 },
    });
    fireEvent(link, down);
    act(() => vi.advanceTimersByTime(600));
    expect(edit).toHaveBeenCalledWith("Media", "Photos", bookmark.href);
    expect(fireEvent.click(link)).toBe(false);
  });
});
