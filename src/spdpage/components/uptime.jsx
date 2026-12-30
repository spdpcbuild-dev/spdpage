// The squares of availability: each is one check, and the newest is on the right.
import { MdArrowUpward } from "react-icons/md";

import { useAttention } from "../attention";
import useClock from "../clock";
import useText from "../text";

const looks = ["down", "up", "retry", "unknown"];
export const share = (value, language) => (value === null ? "–" : `${value.toLocaleString(language)}%`);

export function Squares({ items, label, wide = false }) {
  const text = useText();
  const hours = useClock();
  const said = (at) =>
    new Date(at).toLocaleString(text.language, {
      ...(wide && { weekday: "short" }),
      hour: "numeric",
      minute: "2-digit",
      ...hours,
    });
  return (
    <span className="sp-squares" data-wide={wide} role="img" aria-label={label}>
      {/* From the newest, so that the oldest are those that do not fit */}
      {items.toReversed().map(([at, state, ms]) => (
        <i
          key={at}
          data-state={looks[state]}
          title={[said(at), text(`uptime_${looks[state]}`), Number.isFinite(ms) && `${ms} ms`]
            .filter(Boolean)
            .join(" · ")}
        />
      ))}
    </span>
  );
}

export function NewerMark({ to }) {
  const text = useText();
  return (
    <span className="sp-newer-mark" title={to ? `${text("newerVersion")}: ${to}` : undefined}>
      <MdArrowUpward aria-hidden="true" />
      {text("newerVersion")}
    </span>
  );
}

export function TileState({ group, name, uptime, update }) {
  const text = useText();
  useAttention("uptime", group, name, Boolean(uptime), [
    Number.isFinite(uptime?.down) && { about: "apps", text: "diag_down", minutes: uptime.down },
  ]);
  const day = uptime ? share(uptime.day, text.language) : null;
  return (
    <>
      {uptime && (
        <div className="sp-uptime">
          <Squares items={uptime.beats} label={`${text("availability")}, ${text("uptimeDay")}: ${day}`} />
          <span title={text("uptimeDay")}>{day}</span>
        </div>
      )}
      {update && <NewerMark to={update.to} />}
    </>
  );
}
