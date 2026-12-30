import { useEffect, useState } from "react";
import { MdCheckCircle, MdError, MdHelpOutline, MdInfoOutline, MdWarning } from "react-icons/md";

import { useAppearance } from "../context";
import useText from "../text";
const looks = {
  pending: [MdInfoOutline, "text-sky-600 dark:text-sky-300"],
  empty: [MdHelpOutline, "text-slate-500 dark:text-slate-300"],
  ok: [MdCheckCircle, "text-green-600 dark:text-green-300"],
  expiry: [MdWarning, "text-amber-600 dark:text-amber-300"],
  auth: [MdError, "text-red-600 dark:text-red-300"],
  down: [MdError, "text-red-600 dark:text-red-300"],
};
export function ReadAge({ lastSuccess }) {
  const text = useText();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!Number.isFinite(lastSuccess)) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [lastSuccess]);
  if (!Number.isFinite(lastSuccess)) return <span>{text("diagNever")}</span>;
  const seconds = Math.max(0, Math.floor((now - lastSuccess) / 1000));
  const ago =
    seconds < 60
      ? seconds + " s"
      : seconds < 3600
        ? Math.floor(seconds / 60) + " min"
        : Math.floor(seconds / 3600) + " h";
  return (
    <span title={new Date(lastSuccess).toLocaleString(text.language)}>
      {text("diagLastRead")}: {ago}
    </span>
  );
}
export default function WidgetHealth({ state, lastSuccess, message = false }) {
  const text = useText();
  const { appearance } = useAppearance();
  const show = appearance?.apiState ?? "problems";
  const [open, setOpen] = useState(false);
  const [Icon, color] = looks[state] ?? looks.empty;
  const label = text(`diag_${state}`);
  // A widget that works, or has only begun to read, needs no mark; Settings > Diagnostics tells of all of them.
  if (show !== "always" && (state === "ok" || state === "pending")) return null;
  // Without the mark the words stay when there are no numbers, so that the tile is never empty without a reason.
  if (show === "never")
    return (
      message && (
        <p className="sp-health px-2 py-1 text-xs" role="status">
          {label}
        </p>
      )
    );
  return (
    <div
      data-quiet={!message}
      className="sp-health relative flex flex-wrap items-center justify-start gap-1 px-2 py-1 text-xs"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          event.preventDefault();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        className={`p-1 ${color}`}
        aria-expanded={open}
        aria-label={`${text("diagWidgetState")}: ${label}`}
        onClick={() => setOpen((old) => !old)}
      >
        <Icon aria-hidden="true" size={17} />
      </button>
      {message && (
        <span className={color} role="status">
          {label}
        </span>
      )}
      {open && (
        <span className="flex flex-wrap gap-1 rounded px-1" role="status">
          {!message && <b>{label}</b>}
          <ReadAge lastSuccess={lastSuccess} />
        </span>
      )}
    </div>
  );
}
