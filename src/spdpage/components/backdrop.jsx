import { useAppearance, wallpaperUrls } from "../context";

export default function Backdrop() {
  const { appearance, theme, configWallpaper } = useAppearance();
  const urls = wallpaperUrls(appearance.wallpaper, theme, configWallpaper);
  const quote = (url) => `url("${encodeURI(decodeURI(url)).replaceAll('"', "%22")}")`;
  return (
    <>
      <link rel="stylesheet" href={`${theme.base}/theme.css`} />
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
