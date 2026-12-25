import { readPages } from "spdpage/server/family";
import { readAppearance } from "spdpage/server/store";
import { withPageAuth } from "utils/auth";
import checkAndCopyConfig, { getSettings } from "utils/config/config";
import themes from "utils/styles/themes";

async function getProps({ res, query }) {
  checkAndCopyConfig("settings.yaml");
  const settings = getSettings();

  const color = settings.color || "slate";
  const theme = settings.theme || "dark";

  const pwa = settings.pwa || {};
  // The colours of the look that is shown, so that nothing flashes when the page starts as an application.
  const { appearance, themes: looks } = readAppearance(settings);
  // A simple page for the family is installed as an application of its own.
  const page = query?.page ? readPages().find(({ slug }) => slug === query.page) : null;
  const look = looks.find(({ id }) => id === (page ?? appearance).theme);
  const colour = look?.colour ?? themes[color][theme];
  const name = page?.name || settings.title || "SPDpage";
  const start = page ? `/${page.slug}` : settings.startUrl || "/";

  const manifest = {
    id: start,
    name,
    short_name: name,
    lang: settings.language || "en",
    icons: pwa.icons || [
      {
        src: "/android-chrome-192x192.png?v=5",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/android-chrome-512x512.png?v=5",
        sizes: "512x512",
        type: "image/png",
      },
      {
        // Fills the whole shape that the phone cuts out.
        src: "/maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: pwa.shortcuts,
    theme_color: colour,
    background_color: colour,
    display: "standalone",
    start_url: start,
    scope: "/",
  };

  res.setHeader("Content-Type", "application/manifest+json");
  res.write(JSON.stringify(manifest));
  res.end();

  return {
    props: {},
  };
}

export default function Webmanifest() {
  return null;
}

export const getServerSideProps = withPageAuth(getProps);
