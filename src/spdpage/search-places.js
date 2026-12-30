// What Ctrl+K finds apart from applications and bookmarks: hosts and every setting of the gear.
import { useMemo } from "react";
import { MdSettings, MdStorage } from "react-icons/md";

import { showPlace } from "./attention";
import { useAppearance } from "./context";
import { generalFields, say } from "./forms";
import useText from "./text";

// Page of the settings: the name of the page and the names of the settings on it.
export const settingsPlaces = {
  general: ["general", []],
  look: ["page_look", ["styles", "theme", "wallpaper", "blur", "dim", "icons"]],
  theme: ["ownThemes", []],
  layout: [
    "page_layout",
    [
      "scale",
      "layout",
      "tiles",
      "preview",
      "availability",
      "availabilityChecks",
      "status",
      "apiState",
      "searchTop",
      "searchSize",
      "hosts",
    ],
  ],
  search: ["searchSettings", []],
  access: ["page_access", ["language", "clock", "editAccess"]],
  phone: ["page_phone", []],
  families: ["familyPages", []],
  discovery: ["discovery", []],
  discoveryProposals: ["discoveryProposals", []],
  notifications: ["alerts", []],
  alerts: [
    "notificationSettings",
    ["alertMinutes", "attention", "attentionAbout", "news", "newsAbout", "alertsOutside"],
  ],
  updates: ["updates", ["updatesShow", "dozzleLink", "updatesOf"]],
  files: ["files", []],
  start: ["start", []],
  backup: ["backup", []],
  diagnostics: ["page_diagnostics", []],
  about: ["page_about", []],
};

export const plain = (words) =>
  String(words ?? "")
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");

// The better the match, the higher; 0 is none.
export function matches(words, asked) {
  const [here, wanted] = [plain(words), plain(asked).trim()];
  if (!wanted || !here.includes(wanted)) return 0;
  if (here.startsWith(wanted)) return 3;
  return new RegExp(`[\\s(/-]${wanted.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(here) ? 2 : 1;
}

function openSetting(page, label) {
  window.dispatchEvent(new CustomEvent("spdpage-settings", { detail: page }));
  if (!label) return;
  let tries = 20;
  const find = () => {
    const place = [...document.querySelectorAll(".sp-settings-page :is(.sp-card, label, h3, h4)")].find(
      (element) =>
        element.getAttribute("aria-label") === label ||
        element.firstElementChild?.textContent.trim() === label ||
        element.textContent.trim() === label,
    );
    if (!place) return --tries > 0 && setTimeout(find, 100);
    place.scrollIntoView({ block: "center" });
    place.classList.add("sp-found");
    return setTimeout(() => place.classList.remove("sp-found"), 3000);
  };
  setTimeout(find, 100);
}

export function useSearchPlaces(hosts) {
  const text = useText();
  const { active, available } = useAppearance();
  const names = JSON.stringify((hosts ?? []).map(({ name }) => name));
  return useMemo(() => {
    if (!active || !available) return null;
    const setting = (page, label, about) => ({
      type: "settings",
      key: `${page}-${label}`,
      name: label,
      description: about,
      Icon: MdSettings,
      run: () => openSetting(page, about && label),
    });
    return [
      ...JSON.parse(names).map((name) => ({
        type: "host",
        key: `host-${name}`,
        name: name || text("hostLocal"),
        Icon: MdStorage,
        run: () => showPlace({ host: name }),
      })),
      ...Object.entries(settingsPlaces).flatMap(([page, [title, items]]) => [
        setting(page, text(title)),
        ...items.map((key) => setting(page, text(key), text(title))),
      ]),
      ...generalFields
        .filter(({ elsewhere }) => !elsewhere)
        .map((field) => setting("general", say(field.label, text.language), text("general"))),
    ];
  }, [active, available, names, text]);
}
