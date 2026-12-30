import { MdChevronRight, MdError, MdInfoOutline, MdWarning } from "react-icons/md";

import { showPlace, useAttentionRows } from "../attention";
import { useAppearance } from "../context";
import useText from "../text";

import { useMenu } from "./links";

// An icon with words that glow softly while something needs a look. What it is stands in a list, unfolded by a click.
export default function Attention({ hosts }) {
  const text = useText();
  const rows = useAttentionRows(hosts, useAppearance().appearance.attentionAbout);
  const { menu, setMenu, area } = useMenu();
  if (!rows.length) return null;
  const open = menu !== null;
  return (
    <div className="sp-attention" ref={area}>
      <button
        type="button"
        data-kind={rows[0].kind}
        aria-expanded={open}
        aria-label={`${text("attention")}: ${rows.length}`}
        onClick={() => setMenu(open ? null : "*")}
      >
        <MdInfoOutline aria-hidden="true" />
        <span>{text("attention")}</span>
      </button>
      {open && (
        <ul className="sp-pop" aria-label={text("attention")}>
          {rows.map((row) => {
            const Icon = row.kind === "bad" ? MdError : MdWarning;
            return (
              <li key={row.id}>
                <button
                  type="button"
                  data-kind={row.kind}
                  onClick={() => {
                    setMenu(null);
                    showPlace(row);
                  }}
                >
                  <Icon aria-hidden="true" />
                  <span>
                    <b>{row.name || text("hostLocal")}</b>
                    {row.reasons.map(({ text: key, value }) => (
                      <small key={`${key}-${value}`}>
                        {text(key)}
                        {value !== undefined && `: ${value}`}
                      </small>
                    ))}
                  </span>
                  <MdChevronRight aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
