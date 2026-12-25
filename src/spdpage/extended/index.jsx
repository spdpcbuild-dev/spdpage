// The extended look of tiles whose widget comes from Homepage. The widget stays as it is, this stands under it.
import { useTranslation } from "next-i18next/pages";
import useSWR from "swr";

import useText from "../text";

import { Rows } from "./rows";

import useWidgetAPI from "utils/proxy/use-widget-api";

const addressOf = (widget, image) =>
  `/api/spdpage/extended?${new URLSearchParams({
    group: widget.service_group,
    service: widget.service_name,
    index: widget.index,
    ...(image && { image }),
  })}`;

function useExtended(widget, refreshInterval) {
  const { data, error } = useSWR(addressOf(widget), { refreshInterval });
  return error ? { problem: "down" } : data;
}

function Problem({ reason }) {
  const text = useText();
  return <p className="gaming-note">{text(`ext_${reason === "key" ? "key" : "down"}`)}</p>;
}

function Media({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const data = useExtended(widget, 15_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  const image = (item) => ({ ...item, image: item.image && addressOf(widget, item.image) });
  return (
    <>
      <Rows
        title={text("ext_playing")}
        empty={text("ext_nothing")}
        shape="poster"
        rows={data.playing.map((item) => ({
          ...image(item),
          note: [item.who, item.paused && text("ext_paused"), item.converted && text("ext_converted")]
            .filter(Boolean)
            .join(" · "),
          detail: item.left !== null && `${Math.ceil(item.left)} min`,
        }))}
      />
      <Rows
        title={text("ext_recent")}
        shape="poster"
        rows={data.recent.map((item) => ({
          ...image(item),
          note: item.when && t("common.relativeDate", { value: item.when }),
        }))}
      />
    </>
  );
}

function Photos({ widget }) {
  const text = useText();
  const data = useExtended(widget, 3_600_000);
  if (!data) return null;
  if (data.problem) return <p className="gaming-note">{text(data.problem === "key" ? "ext_photoKey" : "ext_down")}</p>;
  if (!data.photos.length) return null;
  const now = new Date().getFullYear();
  return (
    <>
      <h4>{text(data.random ? "ext_random" : "ext_today")}</h4>
      <div className="sp-photos">
        {data.photos.map(({ id, image, year }) => (
          <figure key={id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={addressOf(widget, image)} alt={String(year ?? "")} loading="lazy" />
            {year && <figcaption title={data.random ? undefined : `${now - year}`}>{year}</figcaption>}
          </figure>
        ))}
      </div>
    </>
  );
}

const downloading = /^(downloading|forcedDL|metaDL|forcedMetaDL|stalledDL|checkingDL|allocating|moving)$/;
const waiting = /^(queuedDL|pausedDL|stoppedDL)$/;
const FOREVER = 8_640_000; // what qBittorrent says when it does not know

// The list is the one the widget reads anyway, so this asks nothing more.
function Downloads({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const { data } = useWidgetAPI(widget, "torrents");
  if (!Array.isArray(data)) return null;
  const active = data.filter(({ state }) => downloading.test(state)).sort((a, b) => b.dlspeed - a.dlspeed);
  const queued = data.filter(({ state }) => waiting.test(state));
  const done = data
    .filter(({ progress, completion_on: at }) => progress === 1 && at > 0)
    .sort((a, b) => b.completion_on - a.completion_on);
  const size = (value) => t("common.bytes", { value, maximumFractionDigits: 1, binary: true });
  return (
    <>
      <Rows
        title={text("ext_downloads")}
        empty={text("ext_noDownloads")}
        rows={[...active, ...queued].slice(0, 6).map((item) => ({
          id: item.hash ?? item.name,
          name: item.name,
          note: [
            `${size(item.size * item.progress)} / ${size(item.size)}`,
            waiting.test(item.state)
              ? text("ext_queued")
              : t("common.bibyterate", { value: item.dlspeed, decimals: 1 }),
            item.dlspeed > 0 && item.eta < FOREVER && t("common.duration", { value: item.eta }),
          ]
            .filter(Boolean)
            .join(" · "),
          progress: item.progress * 100,
          detail: `${Math.floor(item.progress * 100)}%`,
        }))}
      />
      <Rows
        title={text("ext_done")}
        rows={done.slice(0, 3).map((item) => ({
          id: item.hash ?? item.name,
          name: item.name,
          note: t("common.relativeDate", { value: item.completion_on * 1000 }),
          detail: size(item.size),
        }))}
      />
    </>
  );
}

const kindOf = { unhealthy: "bad", restarting: "bad", dead: "bad", paused: "wait", stopped: "off" };

function Environments({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const data = useExtended(widget, 30_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  const several = data.environments.length > 1;
  return (
    <>
      <Rows
        title={text("ext_environments")}
        rows={data.environments.map((item) => ({
          id: item.id,
          name: item.name,
          dot: item.online ? "good" : "bad",
          note: [
            item.stacks > 0 && `${text("ext_stacks")}: ${item.stacks}`,
            item.images > 0 &&
              `${text("ext_images")}: ${t("common.bytes", { value: item.images, maximumFractionDigits: 1 })}`,
          ]
            .filter(Boolean)
            .join(" · "),
          detail: item.running !== null && `${item.running} / ${item.total}`,
        }))}
      />
      <Rows
        title={text("ext_attention")}
        empty={text("ext_allWell")}
        rows={[
          ...data.troubled.map((item) => ({
            id: item.id,
            name: item.name,
            dot: kindOf[item.reason],
            note: [several && item.place, item.about].filter(Boolean).join(" · "),
            detail: text(`state_${item.reason}`),
          })),
          ...data.stoppedStacks.map((item) => ({
            id: `stack-${item.id}`,
            name: item.name,
            dot: "off",
            detail: text("ext_stackStopped"),
          })),
        ]}
      />
    </>
  );
}

const views = {
  plex: Media,
  jellyfin: Media,
  emby: Media,
  immich: Photos,
  qbittorrent: Downloads,
  portainer: Environments,
};

export const hasExtended = (type) => Object.hasOwn(views, type);

// What the extended look already shows is switched off in the widget above it.
export const plainWidget = (widget) =>
  widget.extended && hasExtended(widget.type)
    ? { ...widget, enableNowPlaying: false, enableLeechProgress: false, enableBlocks: true }
    : widget;

export default function Extended({ widget }) {
  const View = views[widget.type];
  return (
    <div className="gaming sp-extended">
      <View widget={widget} />
    </div>
  );
}
