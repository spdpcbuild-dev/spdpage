import Image from "next/image";
import { useState } from "react";

import { pictureVariants } from "spdpage/custom-icon-contrast";

// Bounded cache, shared by repeated icons. The URL in the user's configuration stays untouched.
const cache = new Map();
const MAX_VARIANTS = 96;
function remember(icon, variants) {
  cache.delete(icon);
  cache.set(icon, variants);
  if (cache.size > MAX_VARIANTS) cache.delete(cache.keys().next().value);
}

export default function ContrastPicture({ icon, mode, width, height, alt }) {
  const [loaded, setLoaded] = useState(null);
  const variants = loaded?.icon === icon ? loaded.variants : cache.get(icon);
  const variant = variants?.[mode];
  const edge = variant?.edge ?? false;
  const image = (
    <Image
      src={variant?.url || icon}
      width={width}
      height={height}
      style={{ width, height, objectFit: "contain", maxHeight: "100%", maxWidth: "100%" }}
      alt={alt}
      onLoad={(event) => {
        if (variants) return;
        const next = pictureVariants(event.currentTarget);
        remember(icon, next);
        setLoaded({ icon, variants: next });
      }}
      onError={() => {
        // If a CSP disallows local data images, keep the original and the outline.
        if (!variant?.url) return;
        const fallback = { dark: { edge: true }, light: { edge: true } };
        remember(icon, fallback);
        setLoaded({ icon, variants: fallback });
      }}
    />
  );
  return edge ? <span className="sp-edged">{image}</span> : image;
}
