// @vitest-environment jsdom

import { fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import NoteText, { toggled } from "./note-text";

import { renderWithProviders } from "test-utils/render-with-providers";

describe("the text of a note", () => {
  it("shows headings, lists, bold, code and links, and never HTML", () => {
    const { container } = renderWithProviders(
      <NoteText onTick={() => {}}>
        {"## Shop\n- **milk** and `x`\n[Site](https://a.b/c) https://d.e/f.\n<img src=x>\n---"}
      </NoteText>,
    );
    expect(container.querySelector("h4").textContent).toBe("Shop");
    expect(container.querySelector("strong").textContent).toBe("milk");
    expect(container.querySelector("code").textContent).toBe("x");
    expect([...container.querySelectorAll("a")].map((link) => [link.textContent, link.href])).toEqual([
      ["Site", "https://a.b/c"],
      ["d.e/f", "https://d.e/f"],
    ]);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("hr")).not.toBeNull();
  });

  it("ticks", () => {
    const onTick = vi.fn();
    const { container } = renderWithProviders(<NoteText onTick={onTick}>{"a\n- [ ] milk"}</NoteText>);
    fireEvent.click(container.querySelector("[role=checkbox]"));
    expect(onTick).toHaveBeenCalledWith(1, "- [ ] milk");
    expect(toggled("- [ ] milk")).toBe("- [x] milk");
    expect(toggled("[X] milk")).toBe("[ ] milk");
  });
});
