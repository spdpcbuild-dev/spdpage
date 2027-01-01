import classNames from "classnames";
import BookmarksGroup from "components/bookmarks/group";
import ErrorBoundary from "components/errorboundry";
import QuickLaunch from "components/quicklaunch";
import ServicesGroup from "components/services/group";
import Tab, { slugifyAndEncode } from "components/tab";
import Revalidate from "components/toggles/revalidate";
import Widget from "components/widgets/widget";
import { useTranslation } from "next-i18next/pages";
import dynamic from "next/dynamic";
import Head from "next/head";
import { useRouter } from "next/router";
import Script from "next/script";
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BiError } from "react-icons/bi";
import Backdrop from "spdpage/components/backdrop";
import Bar from "spdpage/components/bar";
import { BookmarkEditSwitch, useBookmarkEditing } from "spdpage/components/bookmark-controls";
import { AppVersion, EditButton, SettingsButton } from "spdpage/components/footer";
import HeaderRow from "spdpage/components/header-row";
import { useHosts } from "spdpage/components/hosts";
import { useSearchKeys } from "spdpage/components/search-parts";
import Sections from "spdpage/components/sections";
import Wizard from "spdpage/components/wizard";
import { AppearanceProvider, useAppearance } from "spdpage/context";
import { EditorProvider, useEditor } from "spdpage/editor-context";
import useSWR, { SWRConfig, useSWRConfig } from "swr";
import { ColorContext } from "utils/contexts/color";
import { SettingsContext } from "utils/contexts/settings";
import { TabContext } from "utils/contexts/tab";
import { ThemeContext } from "utils/contexts/theme";

import useBack from "spdpage/back";
import { refreshDashboardData } from "spdpage/dashboard-refresh";
import { forMain } from "spdpage/family";
import { rightByDefault } from "spdpage/header-sides";
import { readAlerts } from "spdpage/server/alerts";
import { isFirstRun } from "spdpage/server/start";
import { readAppearance } from "spdpage/server/store";
import { withPageAuth } from "utils/auth";
import { getDashboardData } from "utils/config/dashboard";
import useDashboardLanguage from "utils/hooks/dashboard-language";
import useWindowFocus from "utils/hooks/window-focus";
import themes from "utils/styles/themes";

const ThemeToggle = dynamic(() => import("components/toggles/theme"), {
  ssr: false,
});

const ColorToggle = dynamic(() => import("components/toggles/color"), {
  ssr: false,
});

const SignOut = dynamic(() => import("components/toggles/signout"), {
  ssr: false,
});

export const getServerSideProps = withPageAuth(async () => {
  const data = await getDashboardData();
  // Read on every load, outside the cached dashboard data, so a saved look shows at once on every device.
  return {
    props: {
      ...data,
      spdpage: { ...readAppearance(data.initialSettings), alertMinutes: readAlerts().minutes },
      firstRun: isFirstRun(),
    },
  };
});

function Index({ initialSettings, fallback }) {
  const { t } = useTranslation();
  const windowFocused = useWindowFocus();
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const seenHash = useRef(null);
  const seenLocalHash = useRef(null);
  const pendingHash = useRef(null);
  const refreshing = useRef(false);
  const recheck = useRef(null);
  const { editing, open, busy, getLocalConfigHash } = useEditor();
  const { dirty } = useAppearance();
  const protectedView = Boolean(editing || open || busy || dirty);
  const protectedRef = useRef(protectedView);
  useLayoutEffect(() => {
    protectedRef.current = protectedView;
  }, [protectedView]);
  const { data: errorsData } = useSWR("/api/validate");
  const { error: validateError } = errorsData || {};

  const handleHashData = useCallback(
    (hashData) => {
      if (typeof window === "undefined" || !hashData?.hash) return;

      const hash = hashData.hash;
      // The local editor already refreshes the dashboard in place after saving. Only this
      // tab's acknowledgement is authoritative; shared localStorage can be from another tab.
      const acknowledged = getLocalConfigHash?.();
      if (acknowledged && seenLocalHash.current !== acknowledged) {
        seenLocalHash.current = acknowledged;
        seenHash.current = acknowledged;
      }
      if (hash === acknowledged) {
        seenHash.current = hash;
        if (pendingHash.current === hash) pendingHash.current = null;
        localStorage.setItem("hash", hash);
        return;
      }
      const previousHash = seenHash.current ?? localStorage.getItem("hash");
      if (!previousHash) {
        seenHash.current = hash;
        localStorage.setItem("hash", hash);
        return;
      }
      if (previousHash === hash) {
        seenHash.current = hash;
        return;
      }
      // Never unmount the dashboard or discard a form while it is being edited,
      // while a saved change is refreshing, or while another settings dialog is open.
      if (protectedRef.current || document.querySelector(".sp-panel[role='dialog']")) {
        pendingHash.current = hash;
        return;
      }
      if (refreshing.current) {
        pendingHash.current = hash;
        return;
      }

      refreshing.current = true;
      pendingHash.current = null;
      fetch("/api/revalidate")
        .then(async (res) => {
          if (!res.ok) {
            pendingHash.current ??= hash;
            return;
          }
          if (protectedRef.current || document.querySelector(".sp-panel[role='dialog']")) {
            pendingHash.current ??= hash;
            return;
          }
          // The same route is refreshed without replacing the mounted dashboard,
          // keeping the active tab, scroll position and current React state.
          await refreshDashboardData(router, mutate);
          seenHash.current = hash;
          localStorage.setItem("hash", hash);
        })
        .catch(() => {
          pendingHash.current ??= hash;
        })
        .finally(() => {
          refreshing.current = false;
          // If a second change arrived during a successful refresh, check again.
          if (pendingHash.current && seenHash.current === hash && !protectedRef.current) recheck.current?.();
        });
    },
    [getLocalConfigHash, router, mutate],
  );

  const { mutate: mutateHash } = useSWR("/api/hash", { onSuccess: handleHashData });
  useLayoutEffect(() => {
    recheck.current = mutateHash;
  }, [mutateHash]);

  useEffect(() => {
    if (windowFocused) {
      mutateHash();
    }
  }, [windowFocused, mutateHash]);

  useEffect(() => {
    if (!protectedView && pendingHash.current) {
      // Read the current hash again after editing: the local save may already have
      // acknowledged the deferred change, or a genuine external edit may remain.
      mutateHash();
    }
  }, [protectedView, mutateHash]);

  if (validateError) {
    return (
      <div className="w-full h-screen container m-auto justify-center p-10 pointer-events-none">
        <div className="flex flex-col">
          <div className="basis-1/2 bg-theme-500 dark:bg-theme-600 text-theme-600 dark:text-theme-300 m-2 rounded-md font-mono shadow-md border-4 border-transparent">
            <div className="bg-rose-200 text-rose-800 dark:text-rose-200 dark:bg-rose-800 p-2 rounded-md font-bold">
              <BiError className="float-right w-6 h-6" />
              {t("ui.error")}
            </div>
            <div className="p-2 text-theme-100 dark:text-theme-200">
              <pre className="opacity-50 font-bold pb-2">{validateError}</pre>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (errorsData && errorsData.length > 0) {
    return (
      <div className="w-full h-screen container m-auto justify-center p-10 pointer-events-none">
        <div className="flex flex-col">
          {errorsData.map((error, i) => (
            <div
              className="basis-1/2 bg-theme-500 dark:bg-theme-600 text-theme-600 dark:text-theme-300 m-2 rounded-md font-mono shadow-md border-4 border-transparent"
              key={i}
            >
              <div className="bg-amber-200 text-amber-800 dark:text-amber-200 dark:bg-amber-800 p-2 rounded-md font-bold">
                <BiError className="float-right w-6 h-6" />
                {error.name} - {error.config}
              </div>
              <div className="p-2 text-theme-100 dark:text-theme-200">
                <pre className="opacity-50 font-bold pb-2">
                  {t("ui.configReason", {
                    reason: error.reason,
                    line: error.mark?.line,
                  })}
                </pre>
                <pre className="font-italic">{t("ui.checkLogs")}</pre>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <SWRConfig value={{ fallback, fetcher: (resource, init) => fetch(resource, init).then((res) => res.json()) }}>
      <ErrorBoundary>
        <Home initialSettings={initialSettings} />
      </ErrorBoundary>
    </SWRConfig>
  );
}

const headerStyles = {
  boxed:
    "m-5 mb-0 sm:m-9 sm:mb-0 rounded-md shadow-md shadow-theme-900/10 dark:shadow-theme-900/20 bg-theme-100/20 dark:bg-white/5 p-3",
  underlined: "m-5 mb-0 sm:m-9 sm:mb-1 border-b-2 pb-4 border-theme-800 dark:border-theme-200/50",
  clean: "m-5 mb-0 sm:m-9 sm:mb-0",
  boxedWidgets: "m-5 mb-0 sm:m-9 sm:mb-0 sm:mt-1",
};

function getAllServices(services) {
  function getServices(group) {
    let nestedServices = [...group.services];
    if (group.groups.length > 0) {
      nestedServices = [...nestedServices, ...group.groups.map(getServices).flat()];
    }
    return nestedServices;
  }

  return [...services.map(getServices).flat()];
}

function Home({ initialSettings }) {
  useDashboardLanguage(initialSettings.language);
  const { theme, setTheme } = useContext(ThemeContext);
  const { color, setColor } = useContext(ColorContext);
  const { settings, setSettings } = useContext(SettingsContext);
  const { activeTab, setActiveTab } = useContext(TabContext);
  const { asPath } = useRouter();
  const spdpage = useAppearance();
  const showHosts = spdpage.active && spdpage.appearance.hosts === "panel";
  const hosts = useHosts(showHosts, spdpage.appearance);

  useEffect(() => {
    setSettings(initialSettings);
  }, [initialSettings, setSettings]);

  const { data: everyService } = useSWR("/api/services");
  const { data: everyBookmark } = useSWR("/api/bookmarks");
  // What is meant only for a page of the family is not shown here.
  const services = useMemo(() => forMain(everyService), [everyService]);
  const bookmarks = useMemo(() => forMain(everyBookmark), [everyBookmark]);
  const classicEdit = useBookmarkEditing(!spdpage.active && bookmarks.length > 0, activeTab ?? "classic");
  const { data: allWidgets } = useSWR("/api/widgets");
  // The host panel shows what these two show.
  const drawnElsewhere = [
    ...(showHosts ? ["resources", "glances"] : []),
    ...(spdpage.active ? ["greeting"] : []), // stands in the top bar, next to the name of the page
  ];
  const widgets = allWidgets?.filter((widget) => !drawnElsewhere.includes(widget.type));

  const servicesAndBookmarks = [...bookmarks.map((bg) => bg.bookmarks).flat(), ...getAllServices(services)].filter(
    (i) => i?.href,
  );

  useEffect(() => {
    if (!spdpage.active && settings.theme && theme !== settings.theme) {
      setTheme(settings.theme);
    }

    if (settings.color && color !== settings.color) {
      setColor(settings.color);
    }
  }, [settings, color, setColor, theme, setTheme, spdpage.active]);

  const [searching, setSearching] = useState(false);
  const [searchString, setSearchString] = useState("");
  const headerStyle = settings?.headerStyle || "underlined";
  const quicklaunchDisabled = settings?.quicklaunch?.disabled === true;
  const openSearch = useCallback(() => setSearching(true), []);
  const closeSearch = useCallback(() => {
    setSearchString("");
    setSearching(false);
  }, []);
  useBack(searching ? 1 : 0, closeSearch);
  useSearchKeys(spdpage.active, quicklaunchDisabled ? null : openSearch);

  useEffect(() => {
    if (quicklaunchDisabled) return undefined;

    function handleKeyDown(e) {
      if (e.target.tagName === "BODY" || e.target.id === "inner_wrapper") {
        if (
          (e.key.length === 1 &&
            e.key.match(/(\w|\s|[à-ü]|[À-Ü]|[\w\u0430-\u044f])/gi) &&
            !(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)) ||
          // accented characters and the bang may require modifier keys
          e.key.match(/([à-ü]|[À-Ü]|!)/g) ||
          (e.key === "v" && (e.ctrlKey || e.metaKey))
        ) {
          if (e.key.length === 1 && !(e.key === "v" && (e.ctrlKey || e.metaKey))) {
            e.preventDefault();
            // whitespace opens the search but shouldn't be in it
            if (e.key.trim()) {
              setSearchString((currentSearchString) => currentSearchString + e.key);
            }
          }
          setSearching(true);
        } else if (e.key === "Escape") {
          setSearchString("");
          setSearching(false);
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return function cleanup() {
      document.removeEventListener("keydown", handleKeyDown);
    };
  });

  const tabs = useMemo(
    () => [
      ...new Set(
        Object.keys(settings.layout ?? {})
          .map((groupName) => settings.layout[groupName]?.tab?.toString())
          .filter((group) => group),
      ),
    ],
    [settings.layout],
  );

  useEffect(() => {
    if (!activeTab) {
      const initialTab = asPath.substring(asPath.indexOf("#") + 1);
      setActiveTab(initialTab === "/" ? slugifyAndEncode(tabs["0"]) : initialTab);
    }
  });

  const servicesAndBookmarksGroups = useMemo(() => {
    const tabGroupFilter = (g) => g && [activeTab, ""].includes(slugifyAndEncode(settings.layout?.[g.name]?.tab));
    const homeGroupFilter = (g) => !g.services || settings.layout?.[g.name]?.hideOnHome !== true;
    const undefinedGroupFilter = (g) => settings.layout?.[g.name] === undefined;

    const allLayoutGroups = Object.keys(settings.layout ?? {})
      .map((groupName) => services?.find((g) => g.name === groupName) ?? bookmarks?.find((b) => b.name === groupName))
      .filter(tabGroupFilter);
    const layoutGroups = allLayoutGroups.filter(homeGroupFilter);

    if (!settings.layout && JSON.stringify(settings.layout) !== JSON.stringify(initialSettings.layout)) {
      // wait for settings to populate (if different from initial settings), otherwise all the widgets will be requested initially even if we are on a single tab
      return <div />;
    }

    const serviceGroups = services?.filter(tabGroupFilter).filter(homeGroupFilter).filter(undefinedGroupFilter);
    const bookmarkGroups = bookmarks.filter(tabGroupFilter).filter(undefinedGroupFilter);
    const firstLayoutBookmark = layoutGroups.find((group) => group.bookmarks);

    return (
      <>
        {tabs.length > 0 && (
          <div key="tabs" id="tabs" className="m-5 sm:m-9 sm:mt-4 sm:mb-0">
            <ul
              className={classNames(
                "sm:flex rounded-md bg-theme-100/20 dark:bg-white/5",
                settings.cardBlur !== undefined &&
                  `backdrop-blur${settings.cardBlur.length ? "-" : ""}${settings.cardBlur}`,
              )}
              id="myTab"
              data-tabs-toggle="#myTabContent"
              role="tablist"
            >
              {tabs.map((tab) => (
                <Tab key={tab} tab={tab} />
              ))}
            </ul>
          </div>
        )}
        {spdpage.active && (
          <Sections
            key="spdpage-sections"
            groups={[...allLayoutGroups, ...(serviceGroups ?? []), ...bookmarkGroups]}
            bookmarks={bookmarks}
            settings={settings}
            hosts={hosts}
          />
        )}
        {!spdpage.active && layoutGroups.length > 0 && (
          <div key="layoutGroups" id="layout-groups" className="flex flex-wrap m-4 sm:m-8 sm:mt-4 items-start mb-2">
            {layoutGroups.flatMap((group) =>
              group.services
                ? [
                    <ServicesGroup
                      key={group.name}
                      group={group}
                      layout={settings.layout?.[group.name]}
                      maxGroupColumns={settings.fiveColumns ? 5 : settings.maxGroupColumns}
                      disableCollapse={settings.disableCollapse}
                      useEqualHeights={settings.useEqualHeights}
                      groupsInitiallyCollapsed={settings.groupsInitiallyCollapsed}
                    />,
                  ]
                : [
                    ...(group === firstLayoutBookmark && classicEdit.allowed
                      ? [
                          <div key="classic-bookmark-edit" className="w-full">
                            <BookmarkEditSwitch edit={classicEdit} />
                          </div>,
                        ]
                      : []),
                    <BookmarksGroup
                      key={group.name}
                      bookmarks={group}
                      layout={settings.layout?.[group.name]}
                      disableCollapse={settings.disableCollapse}
                      maxGroupColumns={settings.maxBookmarkGroupColumns ?? settings.maxGroupColumns}
                      groupsInitiallyCollapsed={settings.groupsInitiallyCollapsed}
                      bookmarksStyle={settings.bookmarksStyle}
                      bookmarkEdit={classicEdit}
                    />,
                  ],
            )}
          </div>
        )}
        {!spdpage.active && serviceGroups?.length > 0 && (
          <div key="services" id="services" className="flex flex-wrap m-4 sm:m-8 sm:mt-4 items-start mb-2">
            {serviceGroups.map((group) => (
              <ServicesGroup
                key={group.name}
                group={group}
                layout={settings.layout?.[group.name]}
                maxGroupColumns={settings.fiveColumns ? 5 : settings.maxGroupColumns}
                disableCollapse={settings.disableCollapse}
                groupsInitiallyCollapsed={settings.groupsInitiallyCollapsed}
              />
            ))}
          </div>
        )}
        {!spdpage.active && bookmarkGroups?.length > 0 && (
          <div key="bookmarks" id="bookmarks" className="flex flex-wrap m-4 sm:m-8 sm:mt-4 items-start mb-2">
            {!firstLayoutBookmark && classicEdit.allowed && (
              <div className="w-full">
                <BookmarkEditSwitch edit={classicEdit} />
              </div>
            )}
            {bookmarkGroups.map((group) => (
              <BookmarksGroup
                key={group.name}
                bookmarks={group}
                layout={settings.layout?.[group.name]}
                disableCollapse={settings.disableCollapse}
                maxGroupColumns={settings.maxBookmarkGroupColumns ?? settings.maxGroupColumns}
                groupsInitiallyCollapsed={settings.groupsInitiallyCollapsed}
                bookmarksStyle={settings.bookmarksStyle}
                bookmarkEdit={classicEdit}
              />
            ))}
          </div>
        )}
      </>
    );
  }, [hosts, spdpage.active, tabs, activeTab, services, bookmarks, settings, initialSettings.layout, classicEdit]);

  return (
    <>
      <Head>
        <title>{initialSettings.title || "SPDpage"}</title>
        <meta
          name="description"
          content={
            initialSettings.description ||
            "A self-hosted start page for your homelab, with themes, editing in the browser and multi-host monitoring."
          }
        />
        {settings.disableIndexing && <meta name="robots" content="noindex, nofollow" />}
        {settings.base && <base href={settings.base} />}
        {/* from props, not context so its set before running JS */}
        {initialSettings.favicon ? (
          <>
            <link rel="icon" href={initialSettings.favicon} />
            <link rel="apple-touch-icon" sizes="180x180" href={initialSettings.favicon} />
          </>
        ) : (
          <>
            <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=5" />
            <link rel="shortcut icon" href="/homepage.ico?v=5" />
            <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=5" />
            <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=5" />
            <link rel="mask-icon" href="/safari-pinned-tab.svg?v=5" color="#1c6f78" />
          </>
        )}
        <meta name="msapplication-TileColor" content={themes[settings.color || "slate"][settings.theme || "dark"]} />
        <meta
          name="theme-color"
          content={
            (spdpage.active && spdpage.theme?.colour) || themes[settings.color || "slate"][settings.theme || "dark"]
          }
        />
        <meta name="apple-mobile-web-app-title" content={initialSettings.title || "SPDpage"} />
        <meta name="color-scheme" content="dark light"></meta>
      </Head>

      <Script src="/api/config/custom.js" />

      <div
        className={classNames(
          settings.fullWidth || spdpage.active ? "" : "container",
          "relative m-auto flex flex-col justify-start z-10 h-full min-h-screen",
        )}
      >
        {!quicklaunchDisabled && (
          <QuickLaunch
            servicesAndBookmarks={servicesAndBookmarks}
            searchString={searchString}
            setSearchString={setSearchString}
            isOpen={searching}
            setSearching={setSearching}
            hosts={hosts}
          />
        )}
        {spdpage.available && (
          <Bar
            title={initialSettings.title || "SPDpage"}
            greetings={allWidgets?.filter((widget) => widget.type === "greeting").map((widget) => widget.options?.text)}
            bookmarks={bookmarks}
            settings={settings}
            hosts={hosts}
            onSearch={quicklaunchDisabled ? undefined : () => setSearching(true)}
            searchWidget={widgets?.find((widget) => widget.type === "search")}
          />
        )}
        <div
          id="information-widgets"
          className={classNames(
            "flex flex-row flex-wrap justify-between z-20",
            spdpage.active && !widgets?.length && "sp-empty-row",
            headerStyles[headerStyle],
            settings.cardBlur !== undefined &&
              headerStyle === "boxed" &&
              `backdrop-blur${settings.cardBlur.length ? "-" : ""}${settings.cardBlur}`,
          )}
        >
          {spdpage.active && (
            <HeaderRow
              widgets={widgets}
              headerStyle={headerStyle}
              cardBlur={settings.cardBlur}
              onSearch={quicklaunchDisabled ? undefined : openSearch}
            />
          )}
          {!spdpage.active && (
            <div id="widgets-wrap" className={classNames("flex flex-row w-full flex-wrap justify-between gap-x-2")}>
              {widgets && (
                <>
                  {widgets
                    .filter((widget) => !rightByDefault.includes(widget.type))
                    .map((widget, i) => (
                      <Widget
                        key={i}
                        widget={widget}
                        style={{ header: headerStyle, isRightAligned: false, cardBlur: settings.cardBlur }}
                      />
                    ))}

                  <div
                    id="information-widgets-right"
                    className={classNames(
                      "m-auto flex flex-wrap grow sm:basis-auto justify-between md:justify-end",
                      "m-auto flex flex-wrap grow sm:basis-auto justify-between md:justify-end gap-x-2",
                    )}
                  >
                    {widgets
                      .filter((widget) => rightByDefault.includes(widget.type))
                      .map((widget, i) => (
                        <Widget
                          key={i}
                          widget={widget}
                          style={{ header: headerStyle, isRightAligned: true, cardBlur: settings.cardBlur }}
                        />
                      ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {servicesAndBookmarksGroups}

        <div id="footer" className="sp-footer flex flex-col mt-auto p-8 w-full">
          <div id="style" className="flex w-full justify-end">
            <EditButton />
            <SettingsButton />
            {!spdpage.active && !settings?.color && <ColorToggle />}
            <Revalidate />
            <SignOut />
            {!spdpage.active && !settings.theme && <ThemeToggle />}
          </div>

          <div id="version" className="flex mt-4 w-full justify-end">
            {!settings.hideVersion && <AppVersion disableUpdateCheck={settings.disableUpdateCheck} />}
          </div>
        </div>
      </div>
    </>
  );
}

function Page({ initialSettings, fallback }) {
  const spdpage = useAppearance();
  const { theme } = useContext(ThemeContext);
  const { color } = useContext(ColorContext);
  let backgroundImage = "";
  let opacity = initialSettings?.backgroundOpacity ?? 0;
  let backgroundBlur = false;
  let backgroundSaturate = false;
  let backgroundBrightness = false;
  if (initialSettings?.background) {
    const bg = initialSettings.background;
    if (typeof bg === "object") {
      backgroundImage = bg.image || "";
      if (bg.opacity !== undefined) {
        opacity = 1 - bg.opacity / 100;
      }
      backgroundBlur = bg.blur !== undefined;
      backgroundSaturate = bg.saturate !== undefined;
      backgroundBrightness = bg.brightness !== undefined;
    } else {
      backgroundImage = bg;
    }
  }

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    html.classList.remove("dark", "scheme-dark", "scheme-light", "font-plex", "font-plex-data");
    if (initialSettings.font === "plex") html.classList.add("font-plex");
    if (initialSettings.font === "plexData") html.classList.add("font-plex-data");
    html.classList.toggle("dark", theme === "dark");
    html.classList.add(theme === "dark" ? "scheme-dark" : "scheme-light");

    const desiredThemeClass = `theme-${color || initialSettings.color || "slate"}`;
    const themeClassesToRemove = Array.from(html.classList).filter(
      (cls) => cls.startsWith("theme-") && cls !== desiredThemeClass,
    );
    if (themeClassesToRemove.length) {
      html.classList.remove(...themeClassesToRemove);
    }
    if (!html.classList.contains(desiredThemeClass)) {
      html.classList.add(desiredThemeClass);
    }

    // Remove any previously applied inline styles
    body.style.backgroundImage = "";
    body.style.backgroundColor = "";
    body.style.backgroundAttachment = "";
  }, [backgroundImage, opacity, theme, color, initialSettings.color, initialSettings.font]);

  return (
    <>
      {spdpage.active && <Backdrop />}
      {!spdpage.active && backgroundImage && (
        <div
          id="background"
          aria-hidden="true"
          style={{
            backgroundImage: `linear-gradient(rgb(var(--bg-color) / ${opacity}), rgb(var(--bg-color) / ${opacity})), url('${backgroundImage}')`,
          }}
        />
      )}
      <div id="page_wrapper" className="relative h-full">
        <div
          id="inner_wrapper"
          tabIndex="-1"
          className={classNames(
            "w-full h-full overflow-auto",
            !spdpage.active &&
              backgroundBlur &&
              `backdrop-blur${initialSettings.background.blur?.length ? `-${initialSettings.background.blur}` : ""}`,
            !spdpage.active && backgroundSaturate && `backdrop-saturate-${initialSettings.background.saturate}`,
            !spdpage.active && backgroundBrightness && `backdrop-brightness-${initialSettings.background.brightness}`,
          )}
        >
          <Index initialSettings={initialSettings} fallback={fallback} />
        </div>
      </div>
    </>
  );
}

export default function Wrapper({ initialSettings, fallback, spdpage, firstRun }) {
  return (
    <AppearanceProvider initial={spdpage}>
      <EditorProvider>
        <Page initialSettings={initialSettings} fallback={fallback} />
        {spdpage && <Wizard first={firstRun} />}
      </EditorProvider>
    </AppearanceProvider>
  );
}
