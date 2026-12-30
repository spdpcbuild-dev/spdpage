// Build only one image per feature. Its other authentic theme variants are
// inert URLs until the visitor chooses that theme; no hidden image elements.
export function featureVariantName(image, theme) {
  if (!/^[a-z0-9-]+$/.test(image) || !/^[a-z0-9-]+$/.test(theme)) throw new Error("Invalid feature screenshot name");
  const polish = image.endsWith("-pl");
  return `${polish ? image.slice(0, -3) : image}-${theme}${polish ? "-pl" : ""}`;
}

export function featureVariants(image, alt, themes, up, sizeOf) {
  return Object.fromEntries(
    themes.map(([id, label]) => {
      const file = featureVariantName(image, id);
      const dimensions = sizeOf(`docs/screenshots/${file}.webp`).match(/^width="(\d+)" height="(\d+)"$/);
      if (!dimensions || !Number(dimensions[1]) || !Number(dimensions[2])) throw new Error("Invalid feature screenshot dimensions");
      return [
        id,
        { src: `${up}img/shots/${file}.webp`, width: Number(dimensions[1]), height: Number(dimensions[2]), alt: `${alt} (${label})` },
      ];
    }),
  );
}
