const { readFileSync } = require("fs");

const { i18n } = require("./next-i18next.config");
const { version } = require("./package.json");

// The release of Homepage that SPDpage is based on.
const base = readFileSync(`${__dirname}/HOMEPAGE_VERSION`, "utf8").trim().replace(/^v/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: { SPDPAGE_VERSION: version, HOMEPAGE_BASE: base },
  output: "standalone",
  // The background work starts from instrumentation.js, where Next.js would otherwise bundle these with their native parts.
  serverExternalPackages: ["dockerode", "@kubernetes/client-node"],
  // for serverSideTranslations
  outputFileTracingIncludes: {
    "/**": ["./next-i18next.config.js"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.jsdelivr.net",
      },
    ],
    unoptimized: true,
  },
  i18n,
};

module.exports = nextConfig;
