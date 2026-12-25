// A theme made in the theme editor: a few choices, from which all colours of theme.css follow.
// Shared by the server, which writes the file, and the browser, which shows the preview.
const hex = /^#[0-9a-f]{6}$/;
export const ownColours = ["ink", "muted", "accent", "base", "panel"];
export const ownNumbers = { panelAlpha: 100, tileAlpha: 100, lineAlpha: 100, radius: 32 }; // the largest values

export const starting = {
  mode: "dark",
  ink: "#ecf8f6",
  muted: "#acc8ca",
  accent: "#5ceba5",
  base: "#040e18",
  panel: "#061822",
  panelAlpha: 62,
  tileAlpha: 7,
  lineAlpha: 16,
  radius: 14,
};

export function normalizeOwn(input) {
  const source = input && typeof input === "object" ? input : {};
  const result = { ...starting, mode: source.mode === "light" ? "light" : "dark" };
  ownColours.forEach((name) => {
    const value = String(source[name] ?? "").toLowerCase();
    if (hex.test(value)) result[name] = value;
  });
  Object.entries(ownNumbers).forEach(([name, max]) => {
    const value = Number(source[name]);
    if (source[name] !== null && source[name] !== "" && Number.isFinite(value))
      result[name] = Math.min(max, Math.max(0, Math.round(value)));
  });
  return result;
}

const channels = (colour) => [1, 3, 5].map((start) => parseInt(colour.slice(start, start + 2), 16));
const toHex = (values) => `#${values.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
const mix = (left, right, part) =>
  channels(left).map((value, index) => value * (1 - part) + channels(right)[index] * part);

function brightness(colour) {
  const [red, green, blue] = channels(colour).map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// As in WCAG: 4.5 is the least for text that is easy to read.
export function contrast(left, right) {
  const [high, low] = [brightness(left), brightness(right)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

export const onAccent = (accent) => {
  const dark = toHex(mix(accent, "#000000", 0.86));
  return contrast(accent, dark) >= contrast(accent, "#ffffff") ? dark : "#ffffff";
};

export function ownCss(input) {
  const values = normalizeOwn(input);
  const light = values.mode === "light";
  const rgb = (colour) => channels(colour).join(" ");
  const part = (percent) => String(Math.round(Math.min(100, percent)) / 100);
  const lines = {
    ink: rgb(values.ink),
    muted: rgb(values.muted),
    accent: rgb(values.accent),
    "on-accent": rgb(onAccent(values.accent)),
    base: rgb(values.base),
    solid: rgb(values.panel),
    panel: `${rgb(values.panel)} / ${part(values.panelAlpha)}`,
    tile: `255 255 255 / ${part(values.tileAlpha)}`,
    "tile-hover": `255 255 255 / ${part(values.tileAlpha + (light ? 28 : 7))}`,
    line: `${rgb(light ? values.muted : values.ink)} / ${part(values.lineAlpha)}`,
    edge: `255 255 255 / ${part(light ? 90 : values.lineAlpha * 2)}`,
    icon: rgb(light ? toHex(mix(values.accent, values.ink, 0.3)) : values.ink),
    radius: `${values.radius}px`,
  };
  return `:root {\n${Object.entries(lines)
    .map(([name, value]) => `  --sp-${name}: ${value};\n`)
    .join("")}}\n`;
}

// The choices that come closest to another theme, to begin with.
export function ownFromCss(css, mode) {
  const read = (name) => new RegExp(`--sp-${name}:\\s*([^;]+);`).exec(css)?.[1].trim() ?? "";
  const colour = (name) => {
    const values = read(name)
      .split(/[\s/]+/)
      .slice(0, 3)
      .map(Number);
    return values.length === 3 && values.every((value) => value >= 0 && value <= 255) ? toHex(values) : undefined;
  };
  const alpha = (name) => {
    const value = read(name).split("/")[1];
    return value === undefined ? 100 : Number(value) * 100;
  };
  return normalizeOwn({
    mode,
    ...Object.fromEntries(ownColours.map((name) => [name, colour(name)])),
    panel: colour("solid"),
    panelAlpha: alpha("panel"),
    tileAlpha: alpha("tile"),
    lineAlpha: alpha("line"),
    radius: parseFloat(read("radius")),
  });
}
