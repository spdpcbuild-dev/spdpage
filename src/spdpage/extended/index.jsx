// The extended look of tiles whose widget comes from Homepage. The widget stays as it is, this stands under it.
import { useTranslation } from "next-i18next/pages";
import { useLayoutEffect, useRef, useState } from "react";
import { MdPlayArrow } from "react-icons/md";

import useClock from "../clock";
import useText from "../text";

import { countOf, ITEMS, MOST, PHOTOS } from "./amounts";
import { backupTypes } from "./backup-settings";
import BackupDetails from "./backup-view";
import { useFull, useSized } from "./full";
import { fitting, heightFor, rowsFor } from "./gallery";
import { hasSpecializedExtended as hasExtended } from "./kinds";
import { knowledgeTypes } from "./knowledge-settings";
import KnowledgeDetails from "./knowledge-view";
import Kuma from "./kuma-view";
import { dayOf, Library, Requests } from "./library-view";
import MediaExtra from "./media-extra-view";
import NetdataDetails from "./netdata-view";
import NetworkExtra from "./network-extra-view";
import { networkExtraTypes } from "./network-settings";
import NetworkDetails from "./network-view";
import { opsTypes } from "./ops-settings";
import OpsDetails from "./ops-view";
import PeanutDetails from "./peanut-view";
import { Rows } from "./rows";
import { BeszelDetails, CheckmkDetails, NetmapDetails, ScrutinyDetails, TrueNasDetails } from "./server-view";
import SpeedtestHistory from "./speedtest-view";
import { addressOf, Problem, useExtended } from "./use-extended";

import useWidgetAPI from "utils/proxy/use-widget-api";

const added = [
  { name: "movies", option: "showMovies", title: "ext_newMovies", shape: "poster", usual: 2 },
  { name: "series", option: "showSeries", title: "ext_newSeries", shape: "poster", usual: 2 },
  { name: "albums", option: "showAlbums", title: "ext_newAlbums", shape: "cover", usual: 2 },
];

function Media({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const full = useFull();
  const data = useExtended(widget, 15_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  const image = (item) => ({ ...item, image: item.image && addressOf(widget, item.image) });
  // Without a chosen number a list shows a few rows, and more of them when the tile has room.
  const lists = data.added
    ? added.map((list) => ({ ...list, rows: data.added[list.name] ?? [], count: countOf(widget, MOST, list.option) }))
    : [
        {
          name: "recent",
          title: "ext_recent",
          shape: "poster",
          rows: data.recent,
          count: countOf(widget, MOST),
          usual: ITEMS,
        },
      ];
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
      {lists.map(({ name, title, shape, rows, count, usual }) => (
        <Rows
          key={name}
          title={text(title)}
          shape={shape}
          usual={full || count ? undefined : usual}
          rows={rows.slice(0, full ? MOST : (count ?? MOST)).map((item) => ({
            ...image(item),
            note: item.when && t("common.relativeDate", { value: item.when }),
          }))}
        />
      ))}
    </>
  );
}

// The photos fill all the height that the tile has, for example beside a higher one. They never make it higher
// themselves: only the least height counts there.
function Gallery({ photos, count, children }) {
  const area = useRef(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const { current } = area;
    const measure = () => setSize({ width: current.clientWidth, height: current.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watcher = new ResizeObserver(measure);
    watcher.observe(current);
    return () => watcher.disconnect();
  }, []);
  // In a section with a height of its own the photos fit what is there, even one row of them.
  const sized = useSized();
  const least = sized ? 90 : heightFor(Math.min(photos.length, count ?? 2 * fitting(width, 0)), width);
  const shown = photos.slice(0, count ?? fitting(width, Math.max(height, least)));
  let from = 0;
  return (
    <div className="sp-photos" ref={area} style={{ minHeight: least }}>
      <div>
        {width > 0 &&
          rowsFor(shown.length, width, Math.max(height, least)).map((size) => {
            const row = shown.slice(from, from + size);
            from += size;
            return <div key={row[0].id}>{row.map(children)}</div>;
          })}
      </div>
    </div>
  );
}

function Photos({ widget }) {
  const text = useText();
  const full = useFull();
  const data = useExtended(widget, 3_600_000);
  if (!data) return null;
  if (data.problem === "key" && widget.type === "immich") return <p className="gaming-note">{text("ext_photoKey")}</p>;
  if (data.problem) return <Problem reason={data.problem} />;
  if (!data.photos.length) return null;
  const now = new Date().getFullYear();
  return (
    <>
      <h4>{text(data.random ? "ext_random" : "ext_today")}</h4>
      <Gallery photos={data.photos} count={full ? PHOTOS : countOf(widget, MOST)}>
        {({ id, image, year, film }) => (
          <figure key={id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={addressOf(widget, image)} alt={String(year ?? "")} loading="lazy" />
            {year && <figcaption title={data.random ? undefined : `${now - year}`}>{year}</figcaption>}
            {film && <MdPlayArrow aria-hidden="true" />}
          </figure>
        )}
      </Gallery>
    </>
  );
}

const downloading = /^(downloading|forcedDL|metaDL|forcedMetaDL|stalledDL|checkingDL|allocating|moving)$/;
const waiting = /^(queuedDL|pausedDL|stoppedDL)$/;
const FOREVER = 8_640_000; // what qBittorrent says when it does not know

// The highest first: by speed, where those that wait stand last, or by how much is already downloaded.
export function inOrder(torrents, by) {
  const bySpeed = (a, b) => b.dlspeed - a.dlspeed;
  const byProgress = (a, b) => b.progress - a.progress;
  const all = torrents.filter(({ state }) => downloading.test(state) || waiting.test(state));
  if (by === "progress") return all.sort((a, b) => byProgress(a, b) || bySpeed(a, b));
  const waits = ({ state }) => Number(waiting.test(state));
  return all.sort((a, b) => waits(a) - waits(b) || bySpeed(a, b) || byProgress(a, b));
}

// Preserve floor semantics, correcting tiny binary rounding errors for exact integer percentages.
export const downloadPercent = (progress) =>
  Number.isFinite(progress) ? Math.min(100, Math.max(0, Math.floor(progress * 100 + 1e-10))) : null;

// The list is the one the widget reads anyway, so this asks nothing more.
function Downloads({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const full = useFull();
  const { data } = useWidgetAPI(widget, "torrents");
  if (!Array.isArray(data)) return null;
  const list = inOrder(data, widget.downloadsBy);
  const done = data
    .filter(({ progress, completion_on: at }) => progress === 1 && at > 0)
    .sort((a, b) => b.completion_on - a.completion_on);
  const size = (value) => t("common.bytes", { value, maximumFractionDigits: 1, binary: true });
  return (
    <>
      <Rows
        title={text("ext_downloads")}
        empty={text("ext_noDownloads")}
        usual={full ? undefined : 6}
        rows={list.slice(0, full ? 200 : 20).map((item) => ({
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
          detail: downloadPercent(item.progress) !== null ? `${downloadPercent(item.progress)}%` : undefined,
        }))}
      />
      <Rows
        title={text("ext_done")}
        rows={done.slice(0, full ? 20 : 3).map((item) => ({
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

const DAY = 86_400_000;

function Cloud({ widget }) {
  const text = useText();
  const { t } = useTranslation();
  const hours = useClock();
  const full = useFull();
  const data = useExtended(widget, 300_000);
  if (!data) return null;
  if (data.problem) return <Problem reason={data.problem} />;
  // The window of a tile opens for everyone, so it does not ask for an account nobody wanted to give.
  if (!data.account) return full ? null : <p className="gaming-note">{text("ext_cloudAccount")}</p>;
  const now = new Date();
  const today = dayOf({ when: now, clock: true });
  const soon = new Intl.RelativeTimeFormat(text.language, { numeric: "auto" });
  return (
    <>
      <Rows
        title={text("ext_events")}
        empty={text("ext_noUpcoming")}
        rows={data.events.map((item) => {
          const at = new Date(item.when);
          return {
            ...item,
            name: item.name ?? text("ext_untitled"),
            note:
              item.when >= now &&
              [
                soon.format(Math.round((dayOf({ when: at, clock: true }) - today) / DAY), "day"),
                at.toLocaleTimeString(text.language, { hour: "numeric", minute: "2-digit", ...hours }),
              ].join(" · "),
            detail: at.toLocaleDateString(text.language, { day: "numeric", month: "short" }),
          };
        })}
      />
      <Rows
        title={text("ext_files")}
        empty={text("ext_noFiles")}
        usual={full ? undefined : 3}
        rows={data.files.slice(0, full ? undefined : MOST).map((item) => ({
          ...item,
          note: item.when && t("common.relativeDate", { value: item.when }),
        }))}
      />
    </>
  );
}

const views = {
  ...Object.fromEntries(knowledgeTypes.map((type) => [type, KnowledgeDetails])),
  ...Object.fromEntries(opsTypes.map((type) => [type, OpsDetails])),
  ...Object.fromEntries(backupTypes.map((type) => [type, BackupDetails])),
  ...Object.fromEntries(networkExtraTypes.map((type) => [type, NetworkExtra])),
  plex: Media,
  jellyfin: Media,
  emby: Media,
  immich: Photos,
  photoprism: Photos,
  nextcloud: Cloud,
  qbittorrent: Downloads,
  speedtest: SpeedtestHistory,
  uptimekuma: Kuma,
  peanut: PeanutDetails,
  netdata: NetdataDetails,
  netmap: NetmapDetails,
  checkmk: CheckmkDetails,
  beszel: BeszelDetails,
  scrutiny: ScrutinyDetails,
  truenas: TrueNasDetails,
  portainer: Environments,
  sonarr: Library,
  radarr: Library,
  lidarr: Library,
  seerr: Requests,
  overseerr: Requests,
  jellyseerr: Requests,
  gitea: NetworkDetails,
  caddy: NetworkDetails,
  adguard: NetworkDetails,
  mikrotik: NetworkDetails,
  homeassistant: NetworkDetails,
  bazarr: MediaExtra,
  prowlarr: MediaExtra,
  jackett: MediaExtra,
  maintainerr: MediaExtra,
  tautulli: MediaExtra,
  kavita: MediaExtra,
  audiobookshelf: MediaExtra,
  navidrome: MediaExtra,
  jellystat: MediaExtra,
  komga: MediaExtra,
  romm: MediaExtra,
};

export { hasExtended };

// What the extended look already shows is switched off in the widget above it.
export const plainWidget = (widget) =>
  widget.extended && hasExtended(widget.type)
    ? {
        ...widget,
        enableNowPlaying: false,
        enableLeechProgress: false,
        enableQueue: false,
        enableBlocks: true,
        ...(widget.type === "frigate" && { enableRecentEvents: false }),
      }
    : widget;

export default function Extended({ widget }) {
  const View = views[widget.type];
  return (
    <div className="gaming sp-extended">
      <View widget={widget} />
    </div>
  );
}
