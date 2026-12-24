import { FaMemory, FaRegClock, FaThermometerHalf } from "react-icons/fa";
import { FiCpu } from "react-icons/fi";
import { MdDns } from "react-icons/md";
import useSWR from "swr";

import { useEditor } from "../editor-context";
import useText from "../text";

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

export function useHosts(active) {
  const { data } = useSWR(active ? "/api/spdpage/hosts" : null, { refreshInterval: 5000, keepPreviousData: true });
  return data?.hosts;
}

export default function Hosts({ hosts }) {
  const text = useText();
  const { editing, openHost } = useEditor();
  const language = text.language;
  if (!hosts?.length) return null;

  return (
    <section className="sp-hosts" aria-label={text("hostsTitle")}>
      {hosts.map((host) => {
        const memoryFree = host.memoryTotal ? host.memoryTotal - host.memoryUsed : null;
        const round = (value) => (value === null || value === undefined ? "–" : `${Math.round(value)}%`);
        return (
          <article key={host.id} className="sp-host">
            <h2>
              <MdDns aria-hidden="true" />
              <span>{host.name || text("hostLocal")}</span>
              {!host.online && <small>{text("offlineHost")}</small>}
              {editing && (
                <button type="button" className="sp-button" onClick={() => openHost(host.name)}>
                  {text("edit")}
                </button>
              )}
            </h2>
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
            {host.disks?.length > 0 && (
              <ul className="sp-disks">
                {host.disks.map((disk) => {
                  const percent = share(disk.used, disk.total);
                  return (
                    <li key={`${disk.path}-${disk.name}`} title={disk.path}>
                      <div>
                        <b>{disk.name}</b>
                        <span>
                          {disk.total
                            ? `${size(disk.used, language)} ${text("of")} ${size(disk.total, language)}`
                            : text("noData")}
                        </span>
                        <em>{round(percent)}</em>
                      </div>
                      <Bar percent={percent} hot={percent >= host.warnDisk} />
                    </li>
                  );
                })}
              </ul>
            )}
          </article>
        );
      })}
    </section>
  );
}
