import { MdSearch } from "react-icons/md";

import { useAppearance } from "../context";
import useText from "../text";

import { LinksMenu, LinksRow } from "./links";
import { Keys, Provider } from "./search-parts";

const plain = (text) => String(text).replace(/[’`´]/g, "'").trim().toLowerCase();

export default function Bar({ title, greetings = [], bookmarks, settings, onSearch, searchWidget }) {
  const text = useText();
  const { active, appearance } = useAppearance();
  const view = appearance?.linksView;
  const groups = appearance?.bookmarks === "above" ? bookmarks.filter((group) => group.bookmarks?.length) : [];
  // By itself the button only appears where the page has no search field.
  const fieldBelow = searchWidget && appearance.searchBox !== "off";
  const search = appearance.searchTop === "auto" ? (fieldBelow ? "off" : "icon") : appearance.searchTop;

  if (!active) return null;

  return (
    <header className="sp-top">
      <div className="sp-bar">
        <div className="sp-title">
          <h1>{title}</h1>
          {greetings
            .filter((greeting) => greeting && plain(greeting) !== plain(title))
            .map((greeting) => (
              <p key={greeting} className="sp-greeting">
                {greeting}
              </p>
            ))}
        </div>
        <span className="sp-spacer" />
        {onSearch && ["short", "full"].includes(search) && (
          <button
            type="button"
            className="sp-search"
            data-size={search}
            aria-keyshortcuts="Control+K Meta+K"
            onClick={onSearch}
          >
            <MdSearch aria-hidden="true" />
            <span>{text("search")}</span>
            <Keys />
            <Provider quicklaunch={settings.quicklaunch} widget={searchWidget} />
          </button>
        )}
        {onSearch && search === "icon" && (
          <button type="button" className="sp-button sp-square" aria-label={text("search")} onClick={onSearch}>
            <MdSearch />
          </button>
        )}
        {groups.length > 0 && view !== "large" && (
          <LinksMenu
            groups={groups}
            target={settings.target}
            icons={settings.bookmarksStyle === "icons"}
            className={view === "small" ? "sp-narrow-only" : ""}
          />
        )}
      </div>
      {groups.length > 0 && view !== "single" && (
        <LinksRow groups={groups} target={settings.target} icons={settings.bookmarksStyle === "icons"} view={view} />
      )}
    </header>
  );
}
