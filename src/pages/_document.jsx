import { Head, Html, Main, NextScript } from "next/document";

export default function Document({ __NEXT_DATA__ }) {
  const lang = __NEXT_DATA__?.props?.pageProps?._nextI18Next?.initialLocale ?? "en";
  // Set on the server, so the first paint already has the right look.
  const { appearance, themes } = __NEXT_DATA__?.props?.pageProps?.spdpage ?? {};
  const theme = themes?.find((item) => item.id === appearance.theme);
  const look = theme
    ? {
        className: `spdpage ${theme.mode} scheme-${theme.mode}`,
        "data-sp-icons": appearance.icons,
        "data-sp-layout": appearance.layout,
        "data-sp-search": appearance.searchPlace === "row" ? appearance.searchSize : "off",
        "data-sp-tiles": appearance.tiles,
        style: { "--sp-scale-set": appearance.scale / 100 },
      }
    : {};
  const page = __NEXT_DATA__?.page === "/[page]" ? __NEXT_DATA__.query?.page : null;
  const manifest = `/site.webmanifest?v=5${page ? `&page=${encodeURIComponent(page)}` : ""}`;
  return (
    <Html lang={lang} {...look}>
      <Head>
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="manifest" href={manifest} crossOrigin="use-credentials" />
        <link rel="preload" href="/api/config/custom.css" as="style" />
        <link rel="stylesheet" href="/api/config/custom.css" /> {/* eslint-disable-line @next/next/no-css-tags */}
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
