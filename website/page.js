// Themes, the search of widgets, copying and the address in the instructions.
const all = (query, place = document) => [...place.querySelectorAll(query)];

// --- feature screenshot variants
// Keep one image element and load only the active variant. The HTML has an
// Aurora default for no-JS browsers. A saved theme is applied by the page head.
function applyFeatureTheme(theme, images = all("img[data-theme-shots], img[data-catalogue-shots]")) {
  images.forEach((image) => {
    let shot;
    try {
      shot = JSON.parse(image.dataset.themeShots ?? image.dataset.catalogueShots)[theme];
    } catch {
      return;
    }
    if (!shot || typeof shot.src !== "string" || !Number.isInteger(shot.width) || !Number.isInteger(shot.height)
      || shot.width < 1 || shot.height < 1 || typeof shot.alt !== "string") return;
    const values = { width: String(shot.width), height: String(shot.height), alt: shot.alt, src: shot.src };
    for (const [name, value] of Object.entries(values)) {
      if (image.getAttribute(name) !== value) image.setAttribute(name, value);
    }
  });
}

// --- themes
function wear(theme) {
  document.documentElement.dataset.theme = theme;
  all("[data-theme-id]").forEach((button) => button.setAttribute("aria-pressed", button.dataset.themeId === theme));
  applyFeatureTheme(theme);
}
wear(document.documentElement.dataset.theme);
all("[data-theme-id]").forEach((button) =>
  button.addEventListener("click", () => {
    wear(button.dataset.themeId);
    try {
      localStorage.setItem("spdpage-theme", button.dataset.themeId);
    } catch {
      // the choice then lasts for this page only
    }
  }),
);

// --- the menu of narrow screens
const burger = document.querySelector(".burger");
const unfold = (open) => burger.setAttribute("aria-expanded", open);
const unfolded = () => burger.getAttribute("aria-expanded") === "true";
burger.addEventListener("click", () => unfold(!unfolded()));
document.addEventListener("click", (event) => {
  if (!event.target.closest(".burger, #menu") || event.target.closest("#menu a")) unfold(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !unfolded()) return;
  unfold(false);
  burger.focus();
});

// --- search
const find = document.getElementById("find");
if (find) {
  const wall = document.querySelector(".wall");
  const items = all("li", wall).map((item, order) => ({ item, order, ...item.dataset }));
  const found = document.querySelector(".found");
  const none = document.querySelector(".none");
  const category = document.getElementById("widget-category");
  let group = category.value;
  const plain = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").replace(/[łŁ]/g, "l").toLowerCase();
  // How well a word fits: the name counts most, the text of the page least.
  const worth = (entry, word) => {
    if (entry.name.startsWith(word)) return 8;
    if (` ${entry.name}`.includes(` ${word}`)) return 6;
    if (` ${entry.about}`.includes(` ${word}`)) return 4;
    if (entry.name.includes(word)) return 3;
    if (entry.name.replace(/[^\p{L}\p{N}]/gu, "").includes(word.replace(/[^\p{L}\p{N}]/gu, ""))) return 3;
    return word.length > 2 && ` ${entry.text}`.includes(` ${word}`) ? 1 : 0;
  };
  const show = () => {
    const words = plain(find.value).split(/\s+/).filter(Boolean);
    const list = items
      .map((entry) => {
        const each = words.map((word) => worth(entry, word));
        return { ...entry, score: each.includes(0) ? -1 : each.reduce((sum, value) => sum + value, 0) };
      })
      .filter((entry) => entry.score >= 0 && (group === "" || entry.group === group))
      .sort((a, b) => b.score - a.score || a.order - b.order);
    // A word from the name or the description should not drown in pages that only mention it.
    const best = list[0]?.score ?? 0;
    const shown = words.length && best >= 4 * words.length ? list.filter(({ score }) => score > words.length) : list;
    wall.replaceChildren(...shown.map(({ item }) => item));
    none.hidden = shown.length > 0;
    found.textContent = shown.length === 1 ? found.dataset.one : found.dataset.many.replace("987", shown.length);
    found.hidden = shown.length === 0;
  };
  const choose = (value) => {
    group = value;
    category.value = value;
    show();
  };
  find.addEventListener("input", show);
  category.addEventListener("change", () => choose(category.value));
  document.querySelector("[data-clear]").addEventListener("click", () => {
    find.value = "";
    choose("");
    find.focus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.target.closest("input, textarea")) return;
    event.preventDefault();
    find.focus();
  });
}

// --- the address in the instructions
for (const [id, pattern] of [
  ["address", /[^\w.:[\]-]/g],
  ["port", /\D/g],
]) {
  const input = document.getElementById(id);
  input?.addEventListener("input", () => {
    const value = input.value.replace(pattern, "") || input.defaultValue;
    all(`[data-${id}]`).forEach((place) => {
      place.textContent = value;
    });
  });
}

// --- copying
const doneWord = document.documentElement.lang === "pl" ? "Skopiowano" : "Copied";
all("[data-copy]").forEach((button) => {
  const word = button.textContent;
  button.addEventListener("click", async () => {
    const code = button.parentElement.querySelector("code");
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = doneWord;
      setTimeout(() => {
        button.textContent = word;
      }, 1600);
    } catch {
      getSelection().selectAllChildren(code);
    }
  });
});

// --- statistics: nothing is loaded from Google before the visitor agrees
const consent = document.querySelector(".consent");
if (consent) {
  const { stream } = consent.dataset;
  let running = false;
  const measure = () => {
    if (running) return;
    running = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "granted",
    });
    window.gtag("js", new Date());
    window.gtag("config", stream, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${stream}`;
    document.head.append(script);
  };
  // Taking the consent back stops the measuring at once and removes its cookies.
  const stop = () => {
    window[`ga-disable-${stream}`] = true;
    document.cookie
      .split("; ")
      .map((cookie) => cookie.split("=")[0])
      .filter((name) => name.startsWith("_ga"))
      .forEach((name) => {
        ["", `; domain=${location.hostname}`, `; domain=.${location.hostname}`].forEach((domain) => {
          document.cookie = `${name}=; path=/; max-age=0${domain}`;
        });
      });
  };
  let choice = null;
  try {
    choice = localStorage.getItem("spdpage-statistics");
  } catch {
    // without storage the question comes back on the next page
  }
  if (choice === "yes") measure();
  else if (choice !== "no") consent.hidden = false;
  all("[data-consent]", consent).forEach((button) =>
    button.addEventListener("click", () => {
      const { consent: answer } = button.dataset;
      consent.hidden = true;
      try {
        localStorage.setItem("spdpage-statistics", answer);
      } catch {
        // the answer then holds for this page only
      }
      if (answer === "no") {
        stop();
      } else {
        window[`ga-disable-${stream}`] = false;
        measure();
      }
    }),
  );
  document.querySelector("[data-consent-again]")?.addEventListener("click", () => {
    consent.hidden = false;
    consent.querySelector("button").focus();
  });
}
