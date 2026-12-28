import { useTranslation } from "next-i18next/pages";
import { useEffect } from "react";

import normalizeLanguage from "utils/language";

// The Next router stays on /; language is a dashboard setting, not a route.
// A language bundle can be absent or empty when the mounted app switches locale.
export default function useDashboardLanguage(configuredLanguage) {
  const { i18n } = useTranslation();
  const language = normalizeLanguage(configuredLanguage);
  useEffect(() => {
    let current = true;
    const controller = new AbortController();
    async function apply() {
      if (!i18n?.changeLanguage) return;
      const bundle = i18n.getResourceBundle?.(language, "common");
      // A partial/empty bundle must not be mistaken for a loaded language.
      if (
        i18n.getResourceBundle &&
        (!bundle?.hbm || !bundle?.ui) &&
        /^[a-zA-Z]{2,3}(?:-[a-zA-Z]{2,8})?$/.test(language)
      ) {
        try {
          const response = await fetch(`/locales/${encodeURIComponent(language)}/common.json`, {
            signal: controller.signal,
            cache: "no-cache",
          });
          if (response.ok) {
            const dictionary = await response.json();
            if (current && dictionary && typeof dictionary === "object") {
              i18n.addResourceBundle(language, "common", dictionary, true, true);
            }
          }
        } catch {
          // Existing resources and i18next's fallback keep the dashboard usable offline.
        }
      }
      if (current) await i18n.changeLanguage(language);
    }
    apply().catch(() => {});
    return () => {
      current = false;
      controller.abort();
    };
  }, [i18n, language]);
}
