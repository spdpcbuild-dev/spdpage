// Themes, the search of widgets, copying and the address in the instructions.
const all = (query, place = document) => [...place.querySelectorAll(query)];

// --- themes
function wear(theme) {
  document.documentElement.dataset.theme = theme;
  all("[data-theme-id]").forEach((button) => button.setAttribute("aria-pressed", button.dataset.themeId === theme));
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

// --- search
const find = document.getElementById("find");
if (find) {
  const wall = document.querySelector(".wall");
  const items = all("li", wall).map((item, order) => ({ item, order, ...item.dataset }));
  const found = document.querySelector(".found");
  const none = document.querySelector(".none");
  const filters = all(".filters button");
  let group = "";
  const plain = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").replace(/[łŁ]/g, "l").toLowerCase();
  // How well a word fits: the name counts most, the text of the page least.
  const worth = (entry, word) => {
    if (entry.name.startsWith(word)) return 8;
    if (` ${entry.name}`.includes(` ${word}`)) return 6;
    if (` ${entry.about}`.includes(` ${word}`)) return 4;
    if (entry.name.includes(word)) return 3;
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
    filters.forEach((button) => button.setAttribute("aria-pressed", button.dataset.group === value));
    show();
  };
  find.addEventListener("input", show);
  filters.forEach((button) => button.addEventListener("click", () => choose(button.dataset.group)));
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
