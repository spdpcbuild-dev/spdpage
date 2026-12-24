import ResolvedIcon from "components/resolvedicon";
import { useEffect, useRef, useState } from "react";
import { MdLink } from "react-icons/md";

import { useAppearance } from "../context";
import useText from "../text";

function Links({ group, target, icons }) {
  return group.bookmarks.map((bookmark) => (
    <a
      key={`${bookmark.name}-${bookmark.href}`}
      href={bookmark.href}
      target={bookmark.target ?? target ?? "_blank"}
      rel="noreferrer"
      title={icons ? bookmark.name : undefined}
      aria-label={icons ? bookmark.name : undefined}
    >
      <span className="sp-link-icon">
        {bookmark.icon ? (
          <ResolvedIcon icon={bookmark.icon} width={icons ? 28 : 20} height={icons ? 28 : 20} />
        ) : (
          bookmark.abbr || (icons && bookmark.name.slice(0, 2))
        )}
      </span>
      {!icons && bookmark.name}
    </a>
  ));
}

// One open list at a time; a click elsewhere, Escape or following a link folds it.
function useMenu() {
  const [menu, setMenu] = useState(null);
  const area = useRef(null);
  useEffect(() => {
    if (menu === null) return undefined;
    const outside = (event) => {
      if (!area.current?.contains(event.target)) setMenu(null);
    };
    const escape = (event) => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);
  // The click itself must finish first.
  const followed = (event) => event.target.closest("a") && setTimeout(() => setMenu(null));
  return { menu, setMenu, area, followed };
}

// All groups under one button.
export function LinksMenu({ groups, layout, target, icons, className = "" }) {
  const text = useText();
  const { menu, setMenu, area, followed } = useMenu();
  return (
    <div className={`sp-menu ${className}`} ref={area}>
      <button
        type="button"
        className="sp-button"
        aria-label={text("links_single")}
        aria-expanded={menu !== null}
        onClick={() => setMenu(menu === null ? "*" : null)}
      >
        <MdLink />
        <span className="sp-label">{text("links_single")}</span>
      </button>
      {menu !== null && (
        <nav className="sp-pop sp-pop-all" aria-label={text("links_single")} onClick={followed}>
          {groups.map((group) => (
            <div key={group.name} data-icons={icons}>
              <h2>
                {layout?.[group.name]?.icon && <ResolvedIcon icon={layout[group.name].icon} width={18} height={18} />}
                {group.name}
              </h2>
              <Links group={group} target={target} icons={icons} />
            </div>
          ))}
        </nav>
      )}
    </div>
  );
}

// A button for each group.
export function LinksRow({ groups, layout, target, icons, view }) {
  const { menu, setMenu, area, followed } = useMenu();
  const [flip, setFlip] = useState(false);
  const align = useAppearance().appearance?.linksAlign;
  // Near the right edge a list opens towards the left.
  const toggle = (name, event) => {
    setFlip(event.currentTarget.getBoundingClientRect().left + 296 > window.innerWidth);
    setMenu(menu === name ? null : name);
  };
  return (
    <div
      className={`sp-links-row ${view === "small" ? "sp-wide-only" : ""}`}
      data-view={view}
      data-align={align}
      ref={area}
    >
      {groups.map((group) => (
        <div className="sp-menu" key={group.name}>
          <button
            type="button"
            className="sp-button"
            aria-expanded={menu === group.name}
            onClick={(event) => toggle(group.name, event)}
          >
            {/* The names of all groups lie unseen under each one, so that every button is as wide as the widest. */}
            <span className="sp-same">
              <span>
                {layout?.[group.name]?.icon && <ResolvedIcon icon={layout[group.name].icon} width={20} height={20} />}
                {group.name}
              </span>
              {groups.map(({ name }) => (
                <i key={name} data-name={name} data-icon={Boolean(layout?.[name]?.icon)} aria-hidden="true" />
              ))}
            </span>
            {view === "large" && (
              <span className="sp-previews" aria-hidden="true">
                {group.bookmarks
                  .filter((bookmark) => bookmark.icon)
                  .slice(0, 4)
                  .map((bookmark) => (
                    <ResolvedIcon key={bookmark.name} icon={bookmark.icon} width={22} height={22} />
                  ))}
                <small>{group.bookmarks.length}</small>
              </span>
            )}
          </button>
          {menu === group.name && (
            <nav className="sp-pop" data-icons={icons} data-flip={flip} aria-label={group.name} onClick={followed}>
              <Links group={group} target={target} icons={icons} />
            </nav>
          )}
        </div>
      ))}
    </div>
  );
}
