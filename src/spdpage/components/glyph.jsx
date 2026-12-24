import { useAppearance } from "../context";
import { applications, glyphs } from "../glyphs";
import { hasIcon, iconUrl } from "../icon-names";

// "sh-plex.svg", "plex.png", "https://host/icons/hbm-white.png" and "si-plex-#ffffff" all name an application.
export function applicationName(icon) {
  return icon
    .split(/[?]/)[0]
    .split("/")
    .pop()
    .replace(/-#[a-f0-9]{6}$/i, "")
    .replace(/\.(svg|png|webp|jpe?g|ico|gif)$/i, "")
    .replace(/^(sh|si)-/, "")
    .replace(/-(light|dark|white|black)$/, "")
    .toLowerCase();
}

export default function Glyph({ icon, width, height, original }) {
  const { theme } = useAppearance();
  const name = applicationName(icon);
  const size = { width, height, maxWidth: "100%", maxHeight: "100%" };
  // A picture from some address is only trusted to be an application's icon when its name is a known one.
  const free = /^(https?:|\/)/.test(icon) && !applications[name];
  const shape =
    (theme?.icons.includes(name) && `${theme.base}/icons/${name}.svg`) ||
    (!free && hasIcon(name) && iconUrl(name, true));
  if (shape) {
    const mask = `url("${shape}") no-repeat center / contain`;
    return <div className="sp-glyph" style={{ ...size, mask, WebkitMask: mask }} />;
  }
  const path = glyphs[applications[name]];
  if (path) {
    return (
      <svg className="sp-glyph-svg" viewBox="0 0 24 24" style={size} aria-hidden="true">
        <path d={path} />
      </svg>
    );
  }
  // No glyph for this one: keep its shape and take the colour away.
  return <span className="sp-mono">{original}</span>;
}
