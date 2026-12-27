// How a note is written: headings, bold, code, lists, boxes to tick and links. Nothing here is put in as HTML.
import Toggle from "./toggle";

const box = /^\s*(?:[-*]\s+)?\[([ xX])\]\s?(.*)$/;
const parts = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/;

function Words({ children }) {
  return children.split(parts).map((part, index) => {
    if (index % 2 === 0) return part;
    if (part.startsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) return <code key={index}>{part.slice(1, -1)}</code>;
    const [, title, address] = /^\[([^\]]+)\]\((.+)\)$/.exec(part) ?? [];
    return (
      <a key={index} href={address ?? part} target="_blank" rel="noreferrer">
        {title ?? part.replace(/^https?:\/\//, "")}
      </a>
    );
  });
}

export const toggled = (line) => line.replace(/\[([ xX])\]/, (all, mark) => (mark === " " ? "[x]" : "[ ]"));

export default function NoteText({ children, onTick }) {
  return children.split("\n").map((line, index) => {
    const [, mark, label] = box.exec(line) ?? [];
    if (mark !== undefined) {
      const done = mark !== " ";
      return (
        <div key={index} className="sp-tick" data-done={done}>
          <Toggle checked={done} aria-label={label} onChange={() => onTick(index, line)} />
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
