// Lists of Sonarr, Radarr, Lidarr and Seerr.
import { useTranslation } from "next-i18next/pages";

import useClock from "../clock";
import useText from "../text";

import { ITEMS } from "./amounts";
import { useFull } from "./full";
import { Rows } from "./rows";
import { addressOf, Problem, useExtended } from "./use-extended";

const DAY = 86_400_000;

// An episode has its hour. A film or an album has only a day, the same one everywhere.
export function dayOf({ when, clock }) {
  const date = new Date(when);
  return clock
    ? new Date(date.getFullYear(), date.getMonth(), date.getDate())
    : new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function Library({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const hours = useClock();
  const full = useFull();
  const data = useExtended(widget, 15_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  const shape = widget.type === "lidarr" ? "cover" : "poster";
  const picture = (item) => ({ ...item, image: item.image && addressOf(widget, item.image) });
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const soon = new Intl.RelativeTimeFormat(text.language, { numeric: "auto" });
  return (
    <>
      <Rows
        title={text("ext_downloads")}
        empty={text("ext_noDownloads")}
        shape={shape}
        rows={(full ? data.downloads : data.downloads.slice(0, ITEMS)).map((item) => ({
          ...picture(item),
          dot: item.state === "stuck" && "bad",
          note:
            item.state === "downloading"
              ? item.left > 0 && t("common.duration", { value: item.left })
              : text(`ext_${item.state}`),
          detail: Number.isFinite(item.progress) && `${Math.floor(item.progress)}%`,
        }))}
      />
      <Rows
        title={text("ext_upcoming")}
        empty={text("ext_noUpcoming")}
        shape={shape}
        rows={data.upcoming.map((item) => {
          const day = dayOf(item);
          return {
            ...picture(item),
            dot: item.ready && "good",
            note: [
              soon.format(Math.round((day - today) / DAY), "day"),
              item.clock &&
                new Date(item.when).toLocaleTimeString(text.language, { hour: "numeric", minute: "2-digit", ...hours }),
              item.release && text(`ext_${item.release}`),
              item.ready && text("ext_ready"),
            ]
              .filter(Boolean)
              .join(" · "),
            detail: day.toLocaleDateString(text.language, { day: "numeric", month: "short" }),
          };
        })}
      />
    </>
  );
}

const marks = { available: "good", partly: "wait", working: "wait", failed: "bad", declined: "off" };

export function Requests({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const data = useExtended(widget, 60_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  const row = (item) => ({
    ...item,
    name: item.name ?? `#${item.id}`,
    image: item.image && addressOf(widget, item.image),
    note: [item.who, item.when && t("common.relativeDate", { value: item.when })].filter(Boolean).join(" · "),
  });
  return (
    <>
      <Rows
        title={data.waiting > data.pending.length ? `${text("ext_pending")}: ${data.waiting}` : text("ext_pending")}
        empty={text("ext_noPending")}
        shape="poster"
        rows={data.pending.map(row)}
      />
      <Rows
        title={text("ext_requests")}
        shape="poster"
        rows={data.recent.map((item) => ({
          ...row(item),
          dot: marks[item.state],
          about: [text(`ext_${item.state}`), item.about].filter(Boolean).join(" · "),
        }))}
      />
    </>
  );
}
