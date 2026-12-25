// The descriptions of releases, docs/releases/<version>.md, hold both languages: this takes one of them out.
export const released = (names) =>
  names
    .map((name) => /^(\d+)\.(\d+)\.(\d+)\.md$/.exec(name))
    .filter(Boolean)
    .sort((a, b) => b[1] - a[1] || b[2] - a[2] || b[3] - a[3])
    .map(([name]) => name.slice(0, -3));

export function notesOf(source, language) {
  const text = source.replace(/\r/g, "");
  const [english, polish = ""] = /^## Polski$/m.test(text) ? text.split(/^## Polski$/m) : text.split(/^---$/m);
  const lines = (language === "pl" ? polish : english.replace(/^## English$/m, "")).split(/^---$/m)[0].split("\n");
  // Before the first heading or list there are only a picture, the command and links to the installation.
  const start = lines.findIndex((line) => /^(#{2,3} |- |\*\*[^*]+\*\*$)/.test(line));
  if (start < 0) return "";
  return lines
    .slice(start)
    .map((line) => line.replace(/^## /, "### ").replace(/^\*\*([^*]+)\*\*$/, "### $1"))
    .join("\n")
    .trim();
}

// The first new things of a release, each in one sentence and without its links.
export const highlights = (notes, limit = 6) =>
  notes
    .split(/^### /m)
    .find((part) => /^- \*\*/m.test(part))
    ?.split("\n")
    .filter((line) => line.startsWith("- **"))
    .slice(0, limit)
    .map((line) =>
      line
        .slice(2)
        .replace(/\s*\[[^\]]+\]\([^)]+\)\s*$/, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/^(\*\*.+?\*\*.*?[.!?])\s+\p{Lu}.*$/u, "$1"),
    ) ?? [];
