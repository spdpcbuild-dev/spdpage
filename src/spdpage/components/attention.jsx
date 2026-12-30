import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  MdArrowUpward,
  MdDeleteOutline,
  MdInfoOutline,
  MdMovie,
  MdMusicNote,
  MdSchedule,
  MdStorage,
  MdWarning,
} from "react-icons/md";

import { showPlace, useAttentionRows } from "../attention";
import useClock from "../clock";
import { useAppearance } from "../context";
import { lasted, spanOf } from "../spans";
import useText from "../text";
import { useNews } from "../visits";

import { size } from "./hosts";
import { useMenu } from "./links";
import { PREVIEW } from "./preview";

const noneWatched = [];

function useNewsWords() {
  const text = useText();
  const clock = useClock();
  const { language } = text;
  return {
    downloads: ({ what, count }) => [what === "albums" ? MdMusicNote : MdMovie, `${text(`news_${what}`)}: ${count}`],
    breaks: ({ from, to, count, minutes }) => [
      MdSchedule,
      count > 1
        ? `${text("newsBreaks")}: ${count}, ${text("newsTogether")} ${lasted(minutes)}`
        : `${text("newsBreak")} ${lasted(minutes)}, ${spanOf(from, to, language, clock)}`,
    ],
    disks: ({ more, free }) => [
      MdStorage,
      `${text(more > 0 ? "newsMore" : "newsLess")} ${size(Math.abs(more), language)}, ${text("newsFree")} ${size(free, language)}`,
    ],
    updates: ({ version }) => [MdArrowUpward, [text("newerVersion"), version].filter(Boolean).join(" ")],
  };
}

function Entry({ Icon, name, lines, quiet, onOpen, onClear }) {
  const text = useText();
  return (
    <li>
      <button type="button" className="sp-shade-open" data-quiet={quiet} onClick={onOpen}>
        <Icon aria-hidden="true" />
        <span>
          <b>{name}</b>
          {lines.map((line) => (
            <small key={line}>{line}</small>
          ))}
        </span>
      </button>
      <button
        type="button"
        className="sp-shade-clear"
        aria-label={`${text("attentionClearOne")}: ${name}`}
        onClick={onClear}
      >
        <MdDeleteOutline aria-hidden="true" />
      </button>
    </li>
  );
}

// Two pages side by side, moved with a finger or with the names above them. The height follows the page in view.
function Pages({ pages, page, onPage }) {
  const area = useRef(null);
  const [height, setHeight] = useState(undefined);
  useLayoutEffect(() => {
    const list = area.current.children[page];
    const fit = () => setHeight(list.offsetHeight);
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(list);
    return () => watcher.disconnect();
  }, [page, pages.length]);
  const go = (next) => {
    onPage(next);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { current } = area;
    current.scrollTo({ left: next * current.clientWidth, behavior: still ? "auto" : "smooth" });
  };
  return (
    <>
      <div className="sp-shade-tabs" role="tablist">
        {pages.map(({ id, label, count }, place) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`sp-shade-${id}`}
            data-kind={id}
            aria-selected={page === place}
            onClick={() => go(place)}
          >
            {label} <i>{count}</i>
          </button>
        ))}
      </div>
      <div
        className="sp-shade-pages"
        ref={area}
        style={{ height }}
        onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => {
          const next = Math.round(scrollLeft / clientWidth);
          if (next !== page && pages[next]) onPage(next);
        }}
      >
        {pages.map(({ id, list }, place) => (
          <div key={id} role="tabpanel" aria-labelledby={`sp-shade-${id}`} inert={page !== place}>
            {list}
          </div>
        ))}
      </div>
    </>
  );
}

// An icon with words that glow softly while something needs a look; with only news since the last visit it is quiet.
// A click unfolds a shade with the notifications, as on a phone: each can be opened or cleared, and the bin at the
// bottom clears those in view.
export default function Attention({ hosts }) {
  const text = useText();
  const { appearance, alertMinutes } = useAppearance();
  const watched = appearance.attention === "show" ? appearance.attentionAbout : noneWatched;
  const { rows, clear } = useAttentionRows(hosts, watched, alertMinutes);
  const { news, clear: clearNews } = useNews(appearance.news === "show", appearance.newsAbout);
  const words = useNewsWords();
  const { menu, setMenu, area } = useMenu();
  const [page, setPage] = useState(0);
  const [toRight, setToRight] = useState(false);
  const total = rows.length + news.length;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (menu === null) setPage(0);
  }, [menu]);
  if (!total) return null;

  const open = menu !== null;
  const close = () => setMenu(null);
  const nameOf = ({ host, name, disk }) => {
    const place = name || host || text("hostLocal");
    return disk ? `${disk} (${place})` : place;
  };
  const pages = [
    rows.length > 0 && {
      id: "attention",
      label: text("attention"),
      count: rows.length,
      clear: () => clear(rows),
      list: (
        <ul>
          {rows.map((row) => (
            <Entry
              key={row.id}
              Icon={MdWarning}
              name={nameOf(row)}
              lines={row.reasons.map(({ text: key, value }) => text(key) + (value === undefined ? "" : `: ${value}`))}
              onOpen={() => {
                close();
                showPlace(row);
              }}
              onClear={() => clear([row])}
            />
          ))}
        </ul>
      ),
    },
    news.length > 0 && {
      id: "news",
      label: text("news"),
      count: news.length,
      clear: () => clearNews(news),
      list: (
        <ul>
          {news.map((item) => {
            const [Icon, line] = words[item.kind](item);
            return (
              <Entry
                key={item.id}
                quiet
                Icon={Icon}
                name={nameOf(item)}
                lines={[line]}
                onOpen={() => {
                  close();
                  if (item.open) {
                    window.open(item.open, "_blank", "noreferrer");
                    return;
                  }
                  showPlace(item);
                  if (item.kind === "updates") window.dispatchEvent(new CustomEvent(PREVIEW, { detail: item }));
                }}
                onClear={() => clearNews([item])}
              />
            );
          })}
        </ul>
      ),
    },
  ].filter(Boolean);
  const shown = Math.min(page, pages.length - 1);
  const [{ label }] = pages;
  return (
    <div className="sp-attention" ref={area}>
      <button
        type="button"
        className="sp-attention-mark"
        data-quiet={!rows.length}
        aria-expanded={open}
        aria-label={`${label}: ${pages[0].count}`}
        onClick={({ currentTarget }) => {
          // The shade unfolds to the left, unless there is too little room before the mark.
          setToRight(currentTarget.getBoundingClientRect().right < window.innerWidth / 2);
          setMenu(open ? null : "*");
        }}
      >
        <MdInfoOutline aria-hidden="true" />
        <span>{label}</span>
      </button>
      {open && (
        <div className="sp-pop sp-shade" data-to-right={toRight} role="group" aria-label={label}>
          {pages.length > 1 ? <Pages pages={pages} page={shown} onPage={setPage} /> : pages[0].list}
          <button
            type="button"
            className="sp-shade-all"
            aria-label={text("attentionClear")}
            data-tip={text("attentionClear")}
            onClick={() => {
              pages[shown].clear();
              if (pages.length === 1) close();
              else setPage(0);
            }}
          >
            <MdDeleteOutline aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
