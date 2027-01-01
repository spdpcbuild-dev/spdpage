import { useTranslation } from "next-i18next/pages";

import useText from "../text";

import { backupCount, backupEnabled, backupLabel } from "./backup-settings";
import { Rows } from "./rows";
import { Problem, useExtended } from "./use-extended";

const dots = {
  success: "good",
  warning: "wait",
  error: "bad",
  running: "wait",
  pending: "wait",
  stale: "bad",
  canceled: "off",
};

export default function BackupDetails({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const data = useExtended(widget, 60000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  const say = (name) => backupLabel(name, text.language);
  const allow = (name) => backupEnabled(widget, name);
  const fmt = (value) => t("common.bytes", { value });
  const time = (value) => new Date(value).toLocaleString(text.language, { dateStyle: "short", timeStyle: "short" });
  const row = (item) => {
    const dateNotes = allow("backupDates")
      ? ["last", "next", "file", "image"]
          .filter((name) => item[name])
          .map((name) => `${say(name)}: ${time(item[name])}`)
      : [];
    const statusNotes = allow("backupStatus")
      ? [
          item.state && say(item.state),
          item.lastState && `${say("lastResult")}: ${say(item.lastState)}`,
          item.online != null && say(item.online ? "online" : "offline"),
          ...["success", "warning", "error", "snapshots", "files"]
            .filter((name) => item[name] != null)
            .map(
              (name) =>
                `${item.countScope && ["success", "warning", "error"].includes(name) ? `${say(item.countScope)} · ` : ""}${say(name)}: ${item[name]}`,
            ),
        ]
      : [];
    const sizes = allow("backupSizes")
      ? ["stored", "added", "protected", "snapshotSize"]
          .filter((name) => item[name] != null)
          .map((name) => `${say(name)}: ${fmt(item[name])}`)
      : [];
    const used = allow("backupSizes") && Number.isFinite(item.total) && item.total > 0 && Number.isFinite(item.stored);
    return {
      id: item.id,
      name: [item.name ?? say("source"), item.ordinal && `#${item.ordinal}`].filter(Boolean).join(" "),
      dot: allow("backupStatus") && dots[item.state],
      about: statusNotes.filter(Boolean).join(" · "),
      note: [
        ...dateNotes,
        allow("backupDates") && item.duration != null && t("common.duration", { value: item.duration / 1000 }),
      ]
        .filter(Boolean)
        .join(" · "),
      detail: used ? `${fmt(item.stored)} / ${fmt(item.total)}` : sizes.join(" · "),
      progress: used ? Math.min(100, (item.stored / item.total) * 100) : undefined,
    };
  };
  return (
    <>
      {["jobs", "clients", "stores", "history"].map((key) => {
        if (!allow(key === "history" ? "backupHistory" : key === "stores" ? "backupStores" : "backupJobs")) return null;
        if (data.unavailable?.includes(key))
          return <Rows key={key} title={say(key)} rows={[]} empty={say("unavailable")} />;
        if (!Array.isArray(data[key])) return null;
        return (
          <Rows
            key={key}
            title={say(key)}
            empty={say("empty")}
            rows={data[key].slice(0, backupCount(widget)).map(row)}
          />
        );
      })}
    </>
  );
}
