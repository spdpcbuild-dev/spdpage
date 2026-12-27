import { useImperativeHandle, useRef } from "react";

import useText from "../text";

import NoteText, { taskOf, toggled } from "./note-text";
import Toggle from "./toggle";

// Keep ordinary paragraphs together so multi-line selection still works. Positions
// in the toolbar refer to the stored text, including each hidden checklist prefix.
function blocks(body) {
  const result = [];
  let start = 0;
  for (const line of body.split("\n")) {
    const task = taskOf(line);
    const previous = result.at(-1);
    if (!task && previous && !previous.task) previous.value += "\n" + line;
    else result.push({ task, start, offset: start + (task?.prefix.length ?? 0), value: task?.label ?? line });
    start += line.length + 1;
  }
  return result;
}

export default function NoteBody({ editor, body, write, press }) {
  const text = useText();
  const root = useRef(null);
  const current = useRef(null);
  const parts = blocks(body);
  const focus = (from = body.length, to = from) => {
    const index = parts.findLastIndex((part) => part.start <= from);
    const input = root.current.querySelectorAll("textarea")[Math.max(0, index)];
    const offset = Number(input.dataset.offset);
    input.focus({ preventScroll: true });
    input.setSelectionRange(Math.max(0, from - offset), Math.max(0, to - offset));
    if (parts.length > 1) input.scrollIntoView?.({ block: "nearest" });
  };
  useImperativeHandle(editor, () => ({
    focus,
    selection() {
      const input = root.current?.contains(current.current)
        ? current.current
        : Array.from(root.current?.querySelectorAll("textarea") ?? []).at(-1);
      if (!input) return { start: body.length, end: body.length };
      const offset = Number(input.dataset.offset);
      return { start: offset + input.selectionStart, end: offset + input.selectionEnd };
    },
  }));

  return (
    <div
      className="sp-note-body"
      ref={root}
      onClick={(event) => {
        if (event.target === event.currentTarget) focus();
      }}
    >
      {parts.map(({ task, start, offset, value }, index) => {
        const label = task ? task.label || text("noteBox") : text("noteText");
        const formatted = !task && /(?:\*[^*]+\*|<u>|https?:\/\/|`[^`]+`|^#{1,3}\s|^[-*]\s)/m.test(value);
        return (
          <div className="sp-note-line" key={index} data-done={task?.done}>
            {task && (
              <Toggle
                checked={task.done}
                aria-label={label}
                title={text("noteBox") + " · " + label}
                onChange={() => write(body.slice(0, start) + toggled(task.prefix) + body.slice(offset))}
              />
            )}
            <div className="sp-note-input" data-value={value} data-formatted={formatted || undefined}>
              {formatted && (
                <div
                  className="spdnote-rich"
                  onClick={(event) => {
                    if (!event.target.closest("a")) focus(offset + value.length);
                  }}
                >
                  <NoteText>{value}</NoteText>
                </div>
              )}
              <textarea
                data-offset={offset}
                aria-label={task ? text("noteBox") + " " + (index + 1) : text("noteText")}
                placeholder={task ? text("noteBox") : text("noteText")}
                title={text("noteHelp")}
                value={value}
                maxLength={20000 - body.length + value.length}
                rows={1}
                spellCheck
                onFocus={(event) => {
                  current.current = event.currentTarget;
                }}
                onKeyDown={(event) => {
                  const input = event.currentTarget;
                  if (input.selectionStart === input.selectionEnd && !event.nativeEvent.isComposing) {
                    if (event.key === "Backspace" && input.selectionStart === 0 && (task || start)) {
                      event.preventDefault();
                      const cut = task ? start : start - 1;
                      write(body.slice(0, cut) + body.slice(offset), cut);
                      return;
                    }
                    if (event.key === "ArrowUp" && !input.selectionStart && index) {
                      event.preventDefault();
                      focus(start - 1);
                      return;
                    }
                    if (event.key === "ArrowDown" && input.selectionStart === value.length && parts[index + 1]) {
                      event.preventDefault();
                      focus(parts[index + 1].offset);
                      return;
                    }
                  }
                  press(event);
                }}
                onChange={(event) => {
                  const input = event.currentTarget;
                  const next = body.slice(0, offset) + input.value + body.slice(offset + value.length);
                  const split = (input.value.includes("\n") && task) || (!task && input.value.split("\n").some(taskOf));
                  write(next, split ? offset + input.selectionStart : undefined);
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
