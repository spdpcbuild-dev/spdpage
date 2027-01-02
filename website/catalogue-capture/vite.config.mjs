import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const at = (name) => fileURLToPath(new URL(name, import.meta.url));

export default {
  root,
  server: { watch: { ignored: ["**/dist/**", "**/docs/widget-catalogue-images/**"] } },
  // Next image config is injected by Next. This fixture-only Vite renderer uses default settings.
  define: { "process.env.__NEXT_IMAGE_OPTS": "undefined" },
  plugins: [{
    name: "gallery-i18next-formatters",
    transform(code, id) {
      // The application config contains the production formatters, but is exported
      // as CommonJS for Next. Keep their implementation unchanged for this harness.
      if (id.endsWith("/next-i18next.config.js")) return code.replace("module.exports =", "const galleryConfig =") + "\nexport default galleryConfig; export const { i18n } = galleryConfig;";
      return null;
    },
  }],
  resolve: {
    alias: {
      "next-i18next/pages": at("./translation.js"),
      components: at("../../src/components"),
      spdpage: at("../../src/spdpage"),
      utils: at("../../src/utils"),
      widgets: at("../../src/widgets"),
      styles: at("../../src/styles"),
    },
  },
  oxc: { jsx: { runtime: "automatic" } },
};
