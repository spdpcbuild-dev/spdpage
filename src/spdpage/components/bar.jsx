import { MdSearch } from "react-icons/md";

import { useAppearance } from "../context";
import useText from "../text";

import Attention from "./attention";
import { LinksMenu, LinksRow } from "./links";
import { Keys, Provider } from "./search-parts";

const plain = (text) => String(text).replace(/[’`´]/g, "'").trim().toLowerCase();

export default function Bar({ title, greetings = [], bookmarks, settings, onSearch, searchWidget, hosts }) {
  const text = useText();
  const { active, appearance } = useAppearance();
  const view = appearance?.linksView;
  const groups = appearance?.bookmarks === "above" ? bookmarks.filter((group) => group.bookmarks?.length) : [];
  // Among the header widgets there may be no search field yet; then this one stands in for it.
  const here = appearance?.searchPlace === "name" || (appearance?.searchPlace === "row" && !searchWidget);
  const search = here ? appearance.searchSize : "off";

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
        {/* Before the search field, so that neither it nor the bookmarks move when the mark comes, goes or changes its words */}
        {(appearance.attention === "show" || appearance.news === "show") && <Attention hosts={hosts} />}
        {onSearch && ["short", "large", "fill"].includes(search) && (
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
            layout={settings.layout}
            target={settings.target}
            icons={settings.bookmarksStyle === "icons"}
            className={view === "small" ? "sp-narrow-only" : ""}
          />
        )}
      </div>
      {groups.length > 0 && view !== "single" && (
        <LinksRow
          groups={groups}
          layout={settings.layout}
          target={settings.target}
          icons={settings.bookmarksStyle === "icons"}
          view={view}
        />
      )}
    </header>
  );
}
