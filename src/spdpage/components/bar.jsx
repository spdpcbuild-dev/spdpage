import ResolvedIcon from "components/resolvedicon";
import { useEffect, useRef, useState } from "react";
import { MdClose, MdLink, MdOutlineWallpaper, MdPalette, MdSearch } from "react-icons/md";

import { useAppearance } from "../context";
import useText from "../text";

import AppearancePanel from "./appearance-panel";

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

export default function Bar({ title, bookmarks, settings, onSearch }) {
  const text = useText();
  const { active, appearance, themes, theme, change } = useAppearance();
  const [menu, setMenu] = useState(null);
  const [panel, setPanel] = useState(false);
  const bar = useRef(null);
  const groups = appearance.bookmarks === "menu" ? bookmarks.filter((group) => group.bookmarks?.length) : [];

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

  // The classic look keeps Homepage's own page and only adds the way back.
  if (!active) {
    return (
      <>
        <button
          type="button"
          className="sp-classic-button"
          aria-label={text("appearance")}
          onClick={() => setPanel(true)}
        >
          <MdOutlineWallpaper />
        </button>
        {panel && <AppearancePanel onClose={() => setPanel(false)} />}
      </>
    );
  }

  const next = themes[(themes.indexOf(theme) + 1) % themes.length];
  const toggle = (id) => setMenu(menu === id ? null : id);

  return (
    <header className="sp-bar" ref={bar}>
      <h1>{title}</h1>
      {groups.map((group) => (
        <div className="sp-menu sp-wide-only" key={group.name}>
          <button
            type="button"
            className="sp-button"
            aria-expanded={menu === group.name}
            onClick={() => toggle(group.name)}
          >
            {group.name}
          </button>
          {menu === group.name && (
            <nav className="sp-pop" aria-label={group.name}>
              <Links group={group} target={settings.target} />
            </nav>
          )}
        </div>
      ))}
      <span className="sp-spacer" />
      {groups.length > 0 && (
        <div className="sp-menu sp-narrow-only">
          <button
            type="button"
            className="sp-button sp-square"
            aria-label={text("links")}
            aria-expanded={menu === "*"}
            onClick={() => toggle("*")}
          >
            <MdLink />
          </button>
          {menu === "*" && (
            <nav className="sp-pop" aria-label={text("links")}>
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
      {onSearch && (
        <button type="button" className="sp-button sp-square" aria-label={text("search")} onClick={onSearch}>
          <MdSearch />
        </button>
      )}
      <button
        type="button"
        className="sp-button"
        title={text("nextTheme")}
        aria-label={`${text("nextTheme")}: ${next.name}`}
        onClick={() => change({ theme: next.id, wallpaper: "theme" })}
      >
        <MdPalette />
        <span className="sp-label">{theme.name}</span>
      </button>
      <button
        type="button"
        className="sp-button"
        aria-label={text("appearance")}
        aria-expanded={panel}
        onClick={() => setPanel(!panel)}
      >
        {panel ? <MdClose /> : <MdOutlineWallpaper />}
        <span className="sp-label">{text("appearance")}</span>
      </button>
      {panel && <AppearancePanel onClose={() => setPanel(false)} />}
    </header>
  );
}
