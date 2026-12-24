const { i18n } = require("./next-i18next.config");
const { version } = require("./package.json");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: { SPDPAGE_VERSION: version },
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
