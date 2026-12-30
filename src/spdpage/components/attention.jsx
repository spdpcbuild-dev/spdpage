import { MdDeleteOutline, MdInfoOutline, MdWarning } from "react-icons/md";

import { showPlace, useAttentionRows } from "../attention";
import { useAppearance } from "../context";
import useText from "../text";

import { useMenu } from "./links";

// An icon with words that glow softly while something needs a look. A click unfolds a shade with the notifications, as
// on a phone: each can be opened or cleared, and the bin at the bottom clears them all.
export default function Attention({ hosts }) {
  const text = useText();
  const { attentionAbout, attentionAfter } = useAppearance().appearance;
  const { rows, clear } = useAttentionRows(hosts, attentionAbout, attentionAfter);
  const { menu, setMenu, area } = useMenu();
  if (!rows.length) return null;
  const open = menu !== null;
  return (
    <div className="sp-attention" ref={area}>
      <button
        type="button"
        className="sp-attention-mark"
        aria-expanded={open}
        aria-label={`${text("attention")}: ${rows.length}`}
        onClick={() => setMenu(open ? null : "*")}
      >
        <MdInfoOutline aria-hidden="true" />
        <span>{text("attention")}</span>
      </button>
      {open && (
        <div className="sp-pop sp-shade" role="group" aria-label={text("attention")}>
          <ul>
            {rows.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  className="sp-shade-open"
                  onClick={() => {
                    setMenu(null);
                    showPlace(row);
                  }}
                >
                  <MdWarning aria-hidden="true" />
                  <span>
                    <b>{row.name || text("hostLocal")}</b>
                    {row.reasons.map(({ text: key, value }) => (
                      <small key={`${key}-${value}`}>
                        {text(key)}
                        {value !== undefined && `: ${value}`}
                      </small>
                    ))}
                  </span>
                </button>
                <button
                  type="button"
                  className="sp-shade-clear"
                  aria-label={`${text("attentionClearOne")}: ${row.name || text("hostLocal")}`}
                  onClick={() => clear([row])}
                >
                  <MdDeleteOutline aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="sp-shade-all"
            aria-label={text("attentionClear")}
            data-tip={text("attentionClear")}
            onClick={() => {
              clear(rows);
              setMenu(null);
            }}
          >
            <MdDeleteOutline aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
