// How a note is written: headings, bold, code, lists, boxes to tick and links. Nothing here is put in as HTML.
import useText from "../text";

import Toggle from "./toggle";

const box = /^\s*(?:[-*]\s+)?\[([ xX])\]\s?(.*)$/;
const parts =
  /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|<u>[^<\n]+<\/u>|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/;

function Words({ children }) {
  return children.split(parts).map((part, index) => {
    if (index % 2 === 0) return part;
    if (part.startsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    if (part.startsWith("<u>")) return <u key={index}>{part.slice(3, -4)}</u>;
    if (part.startsWith("`")) return <code key={index}>{part.slice(1, -1)}</code>;
    const [, title, address] = /^\[([^\]]+)\]\((.+)\)$/.exec(part) ?? [];
    return (
      <a key={index} href={address ?? part} target="_blank" rel="noreferrer">
        {title ?? part.replace(/^https?:\/\//, "")}
      </a>
    );
  });
}

export function taskOf(line) {
  const match = box.exec(line);
  if (!match) return null;
  const [, mark, label] = match;
  return { done: mark !== " ", label, prefix: line.slice(0, line.length - label.length) };
}

export const toggled = (line) => line.replace(/\[([ xX])\]/, (all, mark) => (mark === " " ? "[x]" : "[ ]"));

export default function NoteText({ children, onTick }) {
  const text = useText();
  return children.split("\n").map((line, index) => {
    const task = taskOf(line);
    if (task) {
      const { done, label } = task;
      return (
        <div key={index} className="sp-tick" data-done={done}>
          <Toggle
            checked={done}
            aria-label={label || text("noteBox")}
            title={text("noteBox") + " · " + label}
            onChange={() => onTick(index, line)}
          />
          <span>
            <Words>{label}</Words>
          </span>
        </div>
      );
    }
    const [, signs, heading] = /^(#{1,3})\s+(.+)$/.exec(line) ?? [];
    if (heading) {
      return (
        <h4 key={index} data-level={signs.length}>
          <Words>{heading}</Words>
        </h4>
      );
    }
    if (/^\s*---+\s*$/.test(line)) return <hr key={index} />;
    const [, space, item] = /^(\s*)[-*]\s+(.*)$/.exec(line) ?? [];
    if (item !== undefined) {
      return (
        <p key={index} className="sp-note-item" style={{ marginLeft: `${space.length * 0.5}em` }}>
          <span>
            <Words>{item}</Words>
          </span>
        </p>
      );
    }
    return (
      <p key={index}>
        <Words>{line || "\u00a0"}</Words>
      </p>
    );
  });
}
