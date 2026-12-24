import ResolvedIcon from "components/resolvedicon";
import { useEffect, useRef, useState } from "react";
import { MdLink, MdSearch } from "react-icons/md";

import { useAppearance } from "../context";
import { placeOf } from "../defaults";
import useText from "../text";

function Links({ group, target }) {
  return group.bookmarks.map((bookmark) => (
    <a
      key={`${bookmark.name}-${bookmark.href}`}
      href={bookmark.href}
      target={bookmark.target ?? target ?? "_blank"}
      rel="noreferrer"
    >
      <span className="sp-link-icon">
        {bookmark.icon ? <ResolvedIcon icon={bookmark.icon} width={20} height={20} /> : bookmark.abbr}
      </span>
      {bookmark.name}
    </a>
  ));
}

const plain = (text) => String(text).replace(/[’`´]/g, "'").trim().toLowerCase();

export default function Bar({ title, greetings = [], bookmarks, settings, onSearch, hasSearch }) {
  const text = useText();
  const { active, appearance } = useAppearance();
  const [menu, setMenu] = useState(null);
  const [flip, setFlip] = useState(false);
  const bar = useRef(null);
  const groups = bookmarks.filter((group) => group.bookmarks?.length && placeOf(appearance, group.name) === "menu");
  // By itself the button only appears where the page has no search field.
  const fieldBelow = hasSearch && appearance.searchBox !== "off";
  const search = appearance.searchTop === "auto" ? (fieldBelow ? "off" : "icon") : appearance.searchTop;

  useEffect(() => {
    if (menu === null) return undefined;
    const outside = (event) => {
      if (!bar.current?.contains(event.target)) setMenu(null);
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

  if (!active) return null;

  // Near the right edge a menu opens towards the left.
  const toggle = (id, event) => {
    setFlip(event.currentTarget.getBoundingClientRect().left + 296 > window.innerWidth);
    setMenu(menu === id ? null : id);
  };
  const view = appearance.linksView;
  // The list folds once a link in it was opened; the click itself must finish first.
  const followed = (event) => event.target.closest("a") && setTimeout(() => setMenu(null));

  return (
    <header className="sp-top" ref={bar}>
      <div className="sp-bar">
        <h1>{title}</h1>
        {greetings
          .filter((greeting) => greeting && plain(greeting) !== plain(title))
          .map((greeting) => (
            <p key={greeting} className="sp-greeting">
              {greeting}
            </p>
          ))}
        <span className="sp-spacer" />
        {onSearch && ["short", "full"].includes(search) && (
          <button type="button" className="sp-search" data-size={search} onClick={onSearch}>
            <MdSearch aria-hidden="true" />
            {text("searchHint")}
          </button>
        )}
        {onSearch && search === "icon" && (
          <button type="button" className="sp-button sp-square" aria-label={text("search")} onClick={onSearch}>
            <MdSearch />
          </button>
        )}
        {groups.length > 0 && view !== "large" && (
          <div className={`sp-menu ${view === "small" ? "sp-narrow-only" : ""}`}>
            <button
              type="button"
              className="sp-button"
              aria-label={text("links")}
              aria-expanded={menu === "*"}
              onClick={(event) => toggle("*", event)}
            >
              <MdLink />
              <span className="sp-label">{text("links")}</span>
            </button>
            {menu === "*" && (
              <nav className="sp-pop sp-pop-all" aria-label={text("links")} onClick={followed}>
                {groups.map((group) => (
                  <div key={group.name}>
                    <h2>{group.name}</h2>
                    <Links group={group} target={settings.target} />
                  </div>
                ))}
              </nav>
            )}
          </div>
        )}
      </div>
      {groups.length > 0 && view !== "single" && (
        <div className={`sp-links-row ${view === "small" ? "sp-wide-only" : ""}`} data-view={view}>
          {groups.map((group) => (
            <div className="sp-menu" key={group.name}>
              <button
                type="button"
                className="sp-button"
                aria-expanded={menu === group.name}
                onClick={(event) => toggle(group.name, event)}
              >
                <span>{group.name}</span>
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
                <nav className="sp-pop" data-flip={flip} aria-label={group.name} onClick={followed}>
                  <Links group={group} target={settings.target} />
                </nav>
              )}
            </div>
          ))}
        </div>
      )}
    </header>
  );
}
