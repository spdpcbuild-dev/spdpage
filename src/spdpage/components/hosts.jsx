import { useEffect, useState, useSyncExternalStore } from "react";
import { FaMemory, FaRegClock, FaThermometerHalf } from "react-icons/fa";
import { FiCpu } from "react-icons/fi";
import {
  MdCheckCircle,
  MdDns,
  MdError,
  MdHelpOutline,
  MdKeyboardArrowDown,
  MdShowChart,
  MdWarning,
} from "react-icons/md";
import useSWR from "swr";

import { UNFOLD } from "../attention";
import { useAppearance } from "../context";
import { useEditor } from "../editor-context";
import useText from "../text";

import Charts from "./charts";

const share = (part, whole) => (whole > 0 && part !== null ? Math.min(100, Math.max(0, (part / whole) * 100)) : null);

export function size(bytes, language, base = 1000) {
  if (bytes === null || bytes === undefined) return "–";
  const units = base === 1024 ? ["B", "KiB", "MiB", "GiB", "TiB"] : ["B", "kB", "MB", "GB", "TB"];
  const step = Math.min(units.length - 1, Math.max(0, Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(base))));
  const value = bytes / base ** step;
  return `${value.toLocaleString(language, { maximumFractionDigits: value < 10 ? 2 : value < 100 ? 1 : 0 })} ${units[step]}`;
}

export function duration(seconds, text) {
  if (seconds === null || seconds === undefined) return "–";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return days > 0 ? `${days} ${text("days")} ${hours} h` : `${hours} h ${minutes} min`;
}

// Neighbouring disks with the same label stand under one heading, in the configured order.
export function diskGroups(disks = []) {
  const groups = [];
  disks.forEach((disk) => {
    const name = disk.group ?? "";
    if (groups.at(-1)?.name === name) groups.at(-1).disks.push(disk);
    else groups.push({ name, disks: [disk] });
  });
  return groups;
}

function Bar({ percent, hot }) {
  return (
    <span className="sp-meter" data-hot={hot || undefined}>
      <span style={{ width: `${percent ?? 0}%` }} />
    </span>
  );
}

function Reading({ icon: Icon, label, value, note, percent, hot }) {
  return (
    <div className="sp-reading">
      <Icon aria-hidden="true" />
      <div>
        <span>{label}</span>
        <b>{value}</b>
        <small>{note}</small>
        {percent !== undefined && <Bar percent={percent} hot={hot} />}
      </div>
    </div>
  );
}

const levelIcons = { ok: MdCheckCircle, warn: MdWarning, fail: MdError, unknown: MdHelpOutline };

// Health of the drives, told by an icon and a word, never by colour alone.
function Drives({ smart }) {
  const text = useText();
  const { language } = text;
  if (!smart.drives.length) return <p className="sp-host-reason">{text(`smart_${smart.problem}`)}</p>;
  return (
    <div className="sp-disk-group">
      <h3>{text("smart")}</h3>
      <ul className="sp-drives">
        {smart.drives.map((drive) => {
          const Icon = levelIcons[drive.level];
          const facts = [
            drive.temperature && `${drive.temperature}°C`,
            drive.hours && `${text("driveHours")} ${Math.round(drive.hours).toLocaleString(language)} h`,
            drive.capacity && size(drive.capacity, language),
          ].filter(Boolean);
          return (
            <li key={`${drive.name}-${drive.model}`} data-level={drive.level}>
              <Icon aria-hidden="true" />
              <div>
                <p>
                  <b>{drive.model || drive.name}</b>
                  <strong>{text(`drive_${drive.level}`)}</strong>
                </p>
                <small>{[drive.model && drive.name, ...facts].filter(Boolean).join(" · ")}</small>
                {drive.signs.map((sign) => (
                  <small key={`${sign.kind}-${sign.name ?? ""}`} className="sp-sign">
                    {text(`sign_${sign.kind}`)}
                    {sign.name && ` ${sign.name}`}
                    {sign.count !== undefined && `: ${sign.count.toLocaleString(language)}`}
                    {["worn", "spare"].includes(sign.kind) && "%"}
                  </small>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const CHARTED = "spdpage-charts";
const listeners = new Set();
let charted = null;

// Charts stay open in this browser until they are closed by hand.
function readCharted() {
  if (charted) return charted;
  try {
    const names = JSON.parse(localStorage.getItem(CHARTED));
    charted = Array.isArray(names) ? names : [];
  } catch {
    charted = [];
  }
  return charted;
}

function toggleCharts(name) {
  const open = readCharted();
  charted = open.includes(name) ? open.filter((other) => other !== name) : [...open, name];
  try {
    localStorage.setItem(CHARTED, JSON.stringify(charted));
  } catch {
    // no storage: they stay open until the page is closed
  }
  listeners.forEach((listener) => listener());
}

const listen = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const none = [];
const useCharted = () => useSyncExternalStore(listen, readCharted, () => none);

// One answer brings the readings and the open live charts, so both change at the same time.
export function useHosts(active, appearance) {
  const open = useCharted();
  const charts = appearance?.hostCharts === "live" ? open : none;
  const every = appearance?.hostsEvery || (appearance?.hostCharts === "live" ? 2 : 0);
  const query = new URLSearchParams([...(every ? [["every", every]] : []), ...charts.map((name) => ["chart", name])]);
  const { data } = useSWR(active ? `/api/spdpage/hosts?${query}` : null, {
    refreshInterval: every ? every * 1000 : 5000,
    refreshWhenHidden: appearance?.hostCharts === "live",
    dedupingInterval: every ? 500 : 2000,
    keepPreviousData: true,
  });
  // keepPreviousData would leave the panel next to the classic readings after switching to them.
  return active ? data?.hosts : undefined;
}

export default function Hosts({ hosts }) {
  const text = useText();
  const { editing, openHost } = useEditor();
  const free = useAppearance().appearance?.diskSpace === "free";
  const language = text.language;
  const [unfolded, setUnfolded] = useState(false);
  const open = useCharted();
  useEffect(() => {
    const unfold = () => setUnfolded(true);
    window.addEventListener(UNFOLD, unfold);
    return () => window.removeEventListener(UNFOLD, unfold);
  }, []);
  if (!hosts?.length) return null;

  const folded = hosts.filter((host) => host.folded);
  const troubled = folded.filter((host) => !host.online).length;
  const panel = (list) => (
    <section className="sp-hosts" aria-label={text("hostsTitle")}>
      {list.map((host) => {
        const memoryFree = host.memoryTotal ? host.memoryTotal - host.memoryUsed : null;
        const round = (value) => (value === null || value === undefined ? "–" : `${Math.round(value)}%`);
        return (
          <article key={host.id} className="sp-host" data-host={host.name ?? ""}>
            <h2>
              <button
                type="button"
                className="sp-host-name"
                aria-expanded={open.includes(host.name)}
                title={text("chartView")}
                onClick={() => toggleCharts(host.name)}
              >
                <MdDns aria-hidden="true" />
                <span>{host.name || text("hostLocal")}</span>
                <MdShowChart aria-hidden="true" />
              </button>
              {!host.online && <small>{text("offlineHost")}</small>}
              {editing && (
                <button type="button" className="sp-button" onClick={() => openHost(host.name)}>
                  {text("edit")}
                </button>
              )}
            </h2>
            {!host.online && host.reason && <p className="sp-host-reason">{text(`host_${host.reason}`)}</p>}
            {host.online && (
              <div className="sp-readings">
                <Reading
                  icon={FiCpu}
                  label="CPU"
                  value={round(host.cpu)}
                  note={
                    host.load === null || host.load === undefined
                      ? ""
                      : `${text("load")} ${host.load.toLocaleString(language, { maximumFractionDigits: 2 })}`
                  }
                  percent={host.cpu ?? null}
                />
                <Reading
                  icon={FaMemory}
                  label={text("memory")}
                  value={size(memoryFree, language, 1024)}
                  note={
                    host.memoryTotal ? `${text("freeOf")} ${size(host.memoryTotal, language, 1024)}` : text("noData")
                  }
                  percent={share(host.memoryUsed ?? null, host.memoryTotal)}
                />
                <Reading
                  icon={FaThermometerHalf}
                  label={text("temperature")}
                  value={
                    host.temperature === null || host.temperature === undefined
                      ? "–"
                      : `${host.temperature.toLocaleString(language, { maximumFractionDigits: 1 })}°C`
                  }
                  note={host.temperature ? `${text("maxTemperature")} ${host.warnTemperature}°C` : text("noData")}
                  percent={host.temperature ?? null}
                  hot={host.temperature >= host.warnTemperature}
                />
                <Reading icon={FaRegClock} label={text("uptime")} value={duration(host.uptime, text)} />
              </div>
            )}
            {open.includes(host.name) && <Charts host={host} />}
            {host.online && host.knownDisks && host.disks.some((disk) => disk.missing) && (
              <p className="sp-host-reason">
                {text("disksMissing")}{" "}
                {host.disks
                  .filter((disk) => disk.missing)
                  .map((disk) => disk.path)
                  .join(", ")}
                . {text("disksKnown")} {host.knownDisks.join(", ") || "–"}.
              </p>
            )}
            {diskGroups(host.disks).map(({ name, disks }) => (
              <div key={`${name}-${disks[0].path}`} className="sp-disk-group">
                {name && <h3>{name}</h3>}
                <ul className="sp-disks">
                  {disks.map((disk) => {
                    const percent = share(disk.used, disk.total);
                    return (
                      <li key={`${disk.path}-${disk.name}`} title={disk.path}>
                        <div>
                          <b>{disk.name}</b>
                          <p>
                            <span>
                              {disk.total
                                ? `${size(free ? disk.total - disk.used : disk.used, language)} ${text(free ? "freeOf" : "usedOf")} ${size(disk.total, language)}`
                                : text("noData")}
                            </span>
                            <em>{round(percent)}</em>
                          </p>
                        </div>
                        <Bar percent={percent} hot={percent >= host.warnDisk} />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {host.online && host.smart && <Drives smart={host.smart} />}
          </article>
        );
      })}
    </section>
  );

  return (
    <>
      {folded.length < hosts.length && panel(hosts.filter((host) => !host.folded))}
      {folded.length > 0 && (
        <button
          type="button"
          className="sp-button sp-more-hosts"
          aria-expanded={unfolded}
          onClick={() => setUnfolded(!unfolded)}
        >
          <MdDns aria-hidden="true" />
          {text("otherHosts")} ({folded.length}){troubled > 0 && ` · ${text("offlineHost")}: ${troubled}`}
          <MdKeyboardArrowDown aria-hidden="true" />
        </button>
      )}
      {unfolded && folded.length > 0 && panel(folded)}
    </>
  );
}
