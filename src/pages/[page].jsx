import FamilyPage from "spdpage/components/family-page";

import { forPage } from "spdpage/family";
import { readPages } from "spdpage/server/family";
import { readAppearance } from "spdpage/server/store";
import { withPageAuth } from "utils/auth";
import { getDashboardData } from "utils/config/dashboard";

const weather = ["openmeteo", "openweathermap", "weatherapi"];

export const getServerSideProps = withPageAuth(async ({ params }) => {
  const page = readPages().find(({ slug }) => slug === params.page);
  if (!page) return { notFound: true };
  const { initialSettings, fallback, ...translations } = await getDashboardData();
  const look = readAppearance(initialSettings);
  // Only what this page shows leaves the server; the rest of the configuration stays there.
  const services = forPage(fallback["/api/services"], page.slug);
  const bookmarks = forPage(fallback["/api/bookmarks"], page.slug);
  const names = [...services, ...bookmarks].map(({ name }) => name);
  const { language, target, statusStyle, favicon, layout, quicklaunch } = initialSettings;
  const settings = {
    language: language ?? null,
    target: target ?? null,
    statusStyle: statusStyle ?? null,
    favicon: favicon ?? null,
    provider: [quicklaunch?.provider].flat()[0] ?? null,
    layout: Object.fromEntries(
      Object.entries(layout ?? {})
        .filter(([name]) => names.includes(name))
        .map(([name, values]) => [name, { icon: values?.icon ?? null }]),
    ),
  };
  return {
    props: {
      ...translations,
      page,
      settings,
      services: JSON.parse(JSON.stringify(services)),
      bookmarks: JSON.parse(JSON.stringify(bookmarks)),
      weather: JSON.parse(
        JSON.stringify(page.weather ? fallback["/api/widgets"].filter(({ type }) => weather.includes(type)) : []),
      ),
      spdpage: {
        ...look,
        appearance: {
          ...look.appearance,
          ...page,
          styles: [],
          hosts: "classic",
          layout: "rows",
          status: look.appearance.status === "time" ? "dot" : look.appearance.status,
        },
        uploads: [],
      },
    },
  };
});

export default FamilyPage;
