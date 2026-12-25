import { useAppearance, wallpaperUrls } from "../context";

export default function Backdrop() {
  const { appearance, theme, configWallpaper, draft } = useAppearance();
  const urls = wallpaperUrls(draft?.wallpaper ?? appearance.wallpaper, theme, configWallpaper);
  const quote = (url) => `url("${encodeURI(decodeURI(url)).replaceAll('"', "%22")}")`;
  return (
    <>
      <link rel="stylesheet" href={`${theme.base}/theme.css${theme.stamp ? `?v=${theme.stamp}` : ""}`} />
      {draft && <style>{draft.css}</style>}
      <div
        id="sp-backdrop"
        aria-hidden="true"
        style={urls ? { "--sp-wide": quote(urls.wide), "--sp-tall": quote(urls.tall) } : undefined}
      >
        <div style={{ opacity: appearance.dim / 100 }} />
      </div>
      <style>{`:root{--sp-blur:${appearance.blur}px}`}</style>
    </>
  );
}
