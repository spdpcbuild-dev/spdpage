// Forms for what Homepage keeps in widgets.yaml and settings.yaml. Used by the editor and by the server.
// A name with a dot is a value one level deeper: "format.dateStyle". Texts are [English, Polish];
// the other languages find theirs by the English one, in languages/*.js.
import { translations } from "./languages";
import { sectionDisplayOptions } from "./section-display";

const yesNo = "boolean";
const sizes = ["xs", "sm", "md", "xl", "2xl", "3xl", "4xl"];
const engines = ["google", "duckduckgo", "bing", "brave", "baidu", "custom"];
const styles = ["short", "medium", "long", "full"];

const place = [
  { name: "label", label: ["Name shown", "Nazwa na stronie"] },
  { name: "latitude", kind: "number", label: ["Latitude", "Szerokość geograficzna"], example: "51.51" },
  { name: "longitude", kind: "number", label: ["Longitude", "Długość geograficzna"], example: "-0.13" },
  { name: "units", options: ["metric", "imperial"], label: ["Units", "Jednostki"] },
  { name: "cache", kind: "number", label: ["Minutes between updates", "Minuty między odświeżeniami"], example: "5" },
];
const size = { name: "text_size", options: sizes, label: ["Text size", "Wielkość tekstu"] };

export const headerForms = {
  openmeteo: {
    title: ["Weather (Open-Meteo, no key)", "Pogoda (Open-Meteo, bez klucza)"],
    help: ["Works at once: only choose your town.", "Działa od razu: wystarczy wybrać miejscowość."],
    places: true,
    fields: [...place, { name: "timezone", label: ["Time zone", "Strefa czasowa"], example: "Europe/London" }],
    start: { units: "metric", cache: "5" },
  },
  weatherapi: {
    title: ["Weather (WeatherAPI)", "Pogoda (WeatherAPI)"],
    help: [
      "Needs a free key: create an account, then copy the API Key from your dashboard.",
      "Wymaga darmowego klucza: załóż konto i skopiuj API Key z panelu.",
    ],
    link: "https://www.weatherapi.com/my/",
    places: true,
    fields: [{ name: "apiKey", secret: true, label: ["API key", "Klucz API"] }, ...place],
    start: { units: "metric", cache: "5" },
  },
  openweathermap: {
    title: ["Weather (OpenWeatherMap)", "Pogoda (OpenWeatherMap)"],
    help: [
      "Needs a key and the One Call API subscription, which has a free tier.",
      "Wymaga klucza oraz subskrypcji One Call API, która ma darmowy próg.",
    ],
    link: "https://home.openweathermap.org/api_keys",
    places: true,
    fields: [{ name: "apiKey", secret: true, label: ["API key", "Klucz API"] }, ...place],
    start: { units: "metric", cache: "5" },
  },
  datetime: {
    title: ["Date and time", "Data i godzina"],
    fields: [
      { name: "format.dateStyle", options: styles, label: ["Date", "Data"] },
      { name: "format.timeStyle", options: styles, label: ["Time", "Godzina"] },
      { name: "format.hour12", kind: yesNo, label: ["12-hour clock", "Zegar 12-godzinny"] },
      size,
      { name: "locale", label: ["Language of the date", "Język daty"], example: "en-GB" },
    ],
    start: { "format.dateStyle": "short", "format.timeStyle": "short", text_size: "xl" },
  },
  search: {
    title: ["Web search", "Wyszukiwarka internetowa"],
    fields: [
      { name: "provider", options: engines, label: ["Search engine", "Wyszukiwarka"] },
      {
        name: "url",
        label: ["Address for a custom engine", "Adres własnej wyszukiwarki"],
        example: "https://www.ecosia.org/search?q=",
      },
      { name: "target", options: ["_blank", "_self"], label: ["Open results in", "Otwieraj wyniki w"] },
      { name: "showSearchSuggestions", kind: yesNo, label: ["Suggestions while typing", "Podpowiedzi przy pisaniu"] },
      { name: "focus", kind: yesNo, label: ["Ready to type when the page opens", "Gotowe do pisania po otwarciu"] },
    ],
    start: { provider: "google", target: "_blank" },
  },
  greeting: {
    title: ["Greeting", "Powitanie"],
    help: [
      "The text stands in smaller letters next to the name of the page. The same text as the name is not shown twice.",
      "Tekst pojawia się mniejszą czcionką obok nazwy strony. Taki sam jak nazwa nie jest powtarzany.",
    ],
    fields: [{ name: "text", label: ["Text", "Tekst"] }, size],
    start: { text: "SPDpage", text_size: "xl" },
  },
  logo: {
    // Homepage calls it a logo. The form adds the icon picker of the shortcuts.
    title: ["Link", "Link"],
    fields: [
      { name: "label", label: ["Name", "Nazwa"] },
      { name: "href", label: ["Address opened by a click", "Adres po kliknięciu"], example: "https://example.com" },
      { name: "icon", ownControl: true },
    ],
    start: {},
  },
  resources: {
    title: ["This machine: resources", "Ta maszyna: zasoby"],
    help: [
      "The hosts panel shows the same and more. Use this for the classic look.",
      "Panel hostów pokazuje to samo i więcej. Ten widżet jest do klasycznego wyglądu.",
    ],
    fields: [
      { name: "label", label: ["Heading", "Podpis"] },
      { name: "cpu", kind: yesNo, label: ["Processor", "Procesor"] },
      { name: "memory", kind: yesNo, label: ["Memory", "Pamięć"] },
      { name: "cputemp", kind: yesNo, label: ["Temperature", "Temperatura"] },
      { name: "uptime", kind: yesNo, label: ["Uptime", "Czas pracy"] },
      { name: "disk", label: ["Disk", "Dysk"], example: "/" },
      { name: "units", options: ["metric", "imperial"], label: ["Units", "Jednostki"] },
    ],
    start: { cpu: "true", memory: "true", disk: "/" },
  },
  glances: {
    title: ["Another machine: Glances", "Inna maszyna: Glances"],
    help: [
      "The hosts panel shows the same and more. Use this for the classic look.",
      "Panel hostów pokazuje to samo i więcej. Ten widżet jest do klasycznego wyglądu.",
    ],
    fields: [
      { name: "url", label: ["Address", "Adres"], example: "http://192.168.1.11:61208" },
      { name: "version", kind: "number", label: ["Glances version", "Wersja Glances"], example: "4" },
      { name: "username", label: ["Login", "Login"] },
      { name: "password", secret: true, label: ["Password", "Hasło"] },
      { name: "label", label: ["Heading", "Podpis"] },
      { name: "cpu", kind: yesNo, label: ["Processor", "Procesor"] },
      { name: "mem", kind: yesNo, label: ["Memory", "Pamięć"] },
      { name: "cputemp", kind: yesNo, label: ["Temperature", "Temperatura"] },
      { name: "uptime", kind: yesNo, label: ["Uptime", "Czas pracy"] },
      { name: "disk", label: ["Disk", "Dysk"], example: "/" },
    ],
    start: { version: "4", cpu: "true", mem: "true" },
  },
};

const languages = (
  "en pl de es fr it af ar bg ca cs da el eo eu fi he hi hr hu id ja ko lv ms nb-NO " +
  "nl no pt pt-BR ro ru sk sl sr sv te th tr uk vi yue zh-Hans zh-Hant"
).split(" ");

export const generalFields = [
  { name: "title", label: ["Name of the page", "Nazwa strony"] },
  { name: "description", label: ["Description for search engines and links", "Opis dla wyszukiwarek i linków"] },
  { name: "language", elsewhere: true, options: languages, label: ["Language", "Język"] },
  {
    name: "target",
    options: ["_blank", "_self"],
    label: ["Open links in", "Otwieraj linki w"],
  },
  { name: "favicon", label: ["Icon of the browser tab", "Ikona karty w przeglądarce"], example: "/icons/favicon.png" },
  {
    name: "groupsInitiallyCollapsed",
    kind: yesNo,
    label: ["Sections folded when the page opens", "Sekcje zwinięte po otwarciu strony"],
  },
  {
    name: "sectionDisplay",
    options: sectionDisplayOptions,
    choiceOnly: true,
    label: ["Section display", "Wyświetlanie Sekcji"],
  },
  {
    name: "bookmarksStyle",
    elsewhere: true,
    options: ["icons"],
    label: ["Links as icons only", "Linki jako same ikony"],
  },
  {
    name: "showStats",
    kind: yesNo,
    label: ["Show Docker container statistics", "Pokazuj statystyki kontenerów Docker"],
  },
  { name: "hideErrors", kind: yesNo, label: ["Hide widget errors", "Ukrywaj błędy widżetów"] },
  {
    name: "quicklaunch.searchDescriptions",
    kind: yesNo,
    label: ["Search also in descriptions", "Szukaj także w opisach"],
  },
  {
    name: "quicklaunch.hideInternetSearch",
    kind: yesNo,
    label: ["Search only on this page, not on the web", "Szukaj tylko na tej stronie, bez internetu"],
  },
  { name: "hideVersion", kind: yesNo, label: ["Hide the line with the version", "Ukryj wiersz z wersją"] },
  { name: "disableUpdateCheck", kind: yesNo, label: ["Do not check for updates", "Nie sprawdzaj aktualizacji"] },
  { name: "disableIndexing", kind: yesNo, label: ["Keep search engines away", "Ukryj przed wyszukiwarkami"] },
];

const sectionDisplayNames = {
  switches: ["Collapsible – with switch panel", "Zwijane – z panelem przełączników"],
  headers: ["Collapsible – without switch panel", "Zwijane – bez panelu przełączników"],
  expanded: ["Always expanded", "Zawsze rozwinięte"],
};

const names = {
  _blank: ["a new tab", "nowej karcie"],
  _self: ["the same tab", "tej samej karcie"],
  metric: ["°C", "°C"],
  imperial: ["°F", "°F"],
  short: ["short", "krótka"],
  medium: ["medium", "średnia"],
  long: ["long", "długa"],
  full: ["full", "pełna"],
  icons: ["yes", "tak"],
  true: ["yes", "tak"],
  false: ["no", "nie"],
  custom: ["custom", "własna"],
  google: ["Google", "Google"],
  duckduckgo: ["DuckDuckGo", "DuckDuckGo"],
  bing: ["Bing", "Bing"],
  brave: ["Brave", "Brave"],
  baidu: ["Baidu", "Baidu"],
};

export function say(texts, language) {
  if (!texts) return "";
  const short = String(language ?? "").slice(0, 2);
  return short === "pl" ? texts[1] : (translations[short]?.forms[texts[0]] ?? texts[0]);
}

function languageName(id) {
  try {
    const name = new Intl.DisplayNames([id], { type: "language" }).of(id);
    return name.charAt(0).toLocaleUpperCase(id) + name.slice(1);
  } catch {
    return id;
  }
}

// Languages with every text of SPDpage first; in the others its own forms are in English.
export const complete = ["en", "pl", "de", "es", "fr", "it"];
export const languageOptions = (partly) =>
  languages.map((id) => [id, complete.includes(id) ? languageName(id) : `${languageName(id)} (${partly})`]);

export function optionName(option, field, language) {
  if (field === "language") return languageName(option);
  if (field === "sectionDisplay" && sectionDisplayNames[option]) return say(sectionDisplayNames[option], language);
  return names[option] ? say(names[option], language) : option;
}

export function getValue(data, name) {
  return name.split(".").reduce((value, key) => (value && typeof value === "object" ? value[key] : undefined), data);
}
