// A page for the people at home: large tiles, a clock, the weather and a search field, and nothing to break.
import classNames from "classnames";
import ErrorBoundary from "components/errorboundry";
import ResolvedIcon from "components/resolvedicon";
import Item from "components/services/item";
import Widget from "components/widgets/widget";
import Head from "next/head";
import { useContext, useEffect, useState, useSyncExternalStore } from "react";
import { MdSearch } from "react-icons/md";
import useSWR, { SWRConfig } from "swr";
import { SettingsContext } from "utils/contexts/settings";
import { ThemeContext } from "utils/contexts/theme";

import useClock from "../clock";
import { AppearanceProvider, useAppearance } from "../context";
import useText from "../text";

import Backdrop from "./backdrop";
import FamilyTheme from "./family-theme";

import { searchProviders } from "components/widgets/search/providers";
import useDashboardLanguage from "utils/hooks/dashboard-language";

const never = () => () => {};

function Clock() {
  const { language } = useText();
  const hours = useClock();
  const ready = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(timer);
  }, []);
  if (!ready) return <div className="sp-family-clock" />; // the server is in another time
  return (
    <div className="sp-family-clock">
      <b>{now.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit", ...hours })}</b>
      <span>{now.toLocaleDateString(language, { weekday: "long", day: "numeric", month: "long" })}</span>
    </div>
  );
}

function Search({ provider }) {
  const text = useText();
  const engine = searchProviders[provider]?.url ? searchProviders[provider] : searchProviders.google;
  return (
    <form
      className="sp-family-search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const words = new FormData(event.currentTarget).get("q").trim();
        if (words) window.open(`${engine.url}${encodeURIComponent(words)}`, "_blank", "noreferrer");
      }}
    >
      <MdSearch aria-hidden="true" />
      <input type="search" name="q" autoComplete="off" placeholder={text("familySearch")} aria-label={text("search")} />
    </form>
  );
}

function Tiles({ group, details }) {
  return (
    <>
      {group.services.length > 0 && (
        <ul className="sp-tiles services-list">
          {group.services.map((service) => (
            <Item
              key={JSON.stringify([service.familyGroup ?? group.name, service.name])}
              displayName={service.familyLabel}
              service={(service.familyDetails ?? details) ? service : { ...service, widgets: [], showStats: false }}
              groupName={service.familyGroup ?? group.name}
            />
          ))}
        </ul>
      )}
      {(group.groups ?? []).map((child) => (
        <Tiles key={child.name} group={child} details={details} />
      ))}
    </>
  );
}

function Links({ group, target }) {
  return (
    <div className="sp-family-links">
      {group.bookmarks.map((bookmark) => (
        <a
          key={`${bookmark.name}-${bookmark.href}`}
          href={bookmark.href}
          target={bookmark.target ?? target ?? "_blank"}
          rel="noreferrer"
        >
          {bookmark.icon ? (
            <ResolvedIcon icon={bookmark.icon} width={48} height={48} />
          ) : (
            <i>{bookmark.abbr || bookmark.name.slice(0, 2)}</i>
          )}
          <span>{bookmark.familyLabel ?? bookmark.name}</span>
        </a>
      ))}
    </div>
  );
}

function Content({ settings, weather, ...first }) {
  const text = useText();
  useDashboardLanguage(settings.language);
  const { theme } = useContext(ThemeContext);
  const { settings: shared, setSettings } = useContext(SettingsContext);
  const { active, theme: look } = useAppearance();
  const { data = first, mutate } = useSWR(`/api/spdpage/pages?page=${first.page.slug}`, {
    fallbackData: first,
    refreshInterval: 60_000,
  });
  const { page, services, bookmarks } = data.page ? data : first;

  // Something out of order is for the one who looks after it, not for the family.
  useEffect(() => setSettings({ ...settings, hideErrors: true }), [settings, setSettings]);
  useEffect(() => {
    const { classList } = document.documentElement;
    classList.toggle("dark", theme === "dark");
    classList.toggle("scheme-dark", theme === "dark");
    classList.toggle("scheme-light", theme !== "dark");
    if (![...classList].some((name) => name.startsWith("theme-"))) classList.add("theme-slate");
  }, [theme]);

  const groups = [...services, ...bookmarks].sort((a, b) => (a.familyPosition ?? 0) - (b.familyPosition ?? 0));
  return (
    <>
      <Head>
        <title>{page.name}</title>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="apple-mobile-web-app-title" content={page.name} />
        {look?.colour && <meta name="theme-color" content={look.colour} />}
        <link rel="icon" href={settings.favicon ?? "/favicon-32x32.png?v=5"} />
        <link rel="apple-touch-icon" href={settings.favicon ?? "/apple-touch-icon.png?v=5"} />
      </Head>
      {active && <Backdrop />}
      <div id="page_wrapper" className="relative h-full">
        <div id="inner_wrapper" className="w-full h-full overflow-auto">
          <main className={classNames("sp-family", !page.details && "sp-family-plain")}>
            <header>
              <h1>{page.name}</h1>
              {page.clock && <Clock />}
              {weather.length > 0 && page.weather && (
                <div className="sp-family-weather">
                  {weather.slice(0, 1).map((widget) => (
                    <Widget key={widget.type} widget={widget} style={{ header: "clean", isRightAligned: true }} />
                  ))}
                </div>
              )}
            </header>
            {page.search && <Search provider={settings.provider} />}
            {shared.hideErrors &&
              groups.map((group) => (
                <section key={`${Boolean(group.bookmarks)}-${group.name}`} className="sp-section">
                  <h2>
                    {settings.layout[group.name]?.icon && (
                      <ResolvedIcon icon={settings.layout[group.name].icon} width={26} height={26} />
                    )}
                    {group.name}
                  </h2>
                  <div className="sp-section-body">
                    {group.bookmarks ? (
                      <Links group={group} target={settings.target} />
                    ) : (
                      <Tiles group={group} details={page.details} />
                    )}
                  </div>
                </section>
              ))}
            {groups.length === 0 && <p className="sp-family-empty">{text("familyEmpty")}</p>}
            <footer className="sp-family-footer">
              <FamilyTheme
                key={page.slug}
                page={page}
                onTheme={(selected) =>
                  mutate(
                    (previous) => {
                      const current = previous?.page ? previous : first;
                      return { ...current, page: { ...current.page, theme: selected } };
                    },
                    { revalidate: false },
                  )
                }
              />
            </footer>
          </main>
        </div>
      </div>
    </>
  );
}

export default function FamilyPage({ spdpage, ...rest }) {
  return (
    <SWRConfig value={{ fetcher: (resource, init) => fetch(resource, init).then((response) => response.json()) }}>
      <AppearanceProvider initial={spdpage}>
        <ErrorBoundary>
          <Content {...rest} />
        </ErrorBoundary>
      </AppearanceProvider>
    </SWRConfig>
  );
}
