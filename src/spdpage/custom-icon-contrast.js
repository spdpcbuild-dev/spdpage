// Display-only variants for pictures outside the bundled icon pack. Never touch the source bytes.
const luminance = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export function readablePixels(source, width, height, mode) {
  if (width < 1 || height < 1 || source.length !== width * height * 4 || !["dark", "light"].includes(mode))
    return { pixels: null, edge: true };
  const n = width * height;
  const dark = mode === "dark";
  const alpha = (i) => source[i * 4 + 3];
  const faint = new Uint8Array(n);
  let opaque = 0;
  let transparent = 0;
  let faintCount = 0;
  for (let i = 0; i < n; i += 1) {
    if (alpha(i) < 64) {
      transparent += 1;
    } else {
      opaque += 1;
      const light = luminance(...source.subarray(i * 4, i * 4 + 3));
      faint[i] = Number(dark ? light < 70 : light > 202);
      faintCount += faint[i];
    }
  }
  if (!opaque || faintCount < opaque * 0.025) return { pixels: null, edge: false };
  // Do not recolour opaque photographs or backgrounds. A rim preserves their original colours.
  if (transparent < n * 0.025) return { pixels: null, edge: faintCount > opaque * 0.25 };
  const visited = new Uint8Array(n);
  const mask = new Uint8Array(n);
  let changed = 0;
  const neighbors = (i) => {
    const x = i % width;
    return [
      x > 0 ? i - 1 : -1,
      x + 1 < width ? i + 1 : -1,
      i >= width ? i - width : -1,
      i + width < n ? i + width : -1,
    ];
  };
  for (let start = 0; start < n; start += 1) {
    if (!faint[start] || visited[start]) continue;
    const queue = [start];
    visited[start] = 1;
    let outside = 0;
    let contrast = 0;
    for (let j = 0; j < queue.length; j += 1) {
      for (const i of neighbors(queue[j])) {
        if (i < 0 || alpha(i) < 64) outside += 1;
        else if (!faint[i]) contrast += 1;
        else if (!visited[i]) {
          visited[i] = 1;
          queue.push(i);
        }
      }
    }
    // A component supported by adjacent opaque contrast is part of an already-readable logo.
    if (!outside || contrast > outside * 0.8 || queue.length < 2) continue;
    for (const i of queue) mask[i] = 1;
    changed += queue.length;
  }
  if (changed < opaque * 0.025) return { pixels: null, edge: faintCount > opaque * 0.25 };
  const pixels = new Uint8ClampedArray(source);
  for (let i = 0; i < n; i += 1) {
    if (!mask[i]) continue;
    for (let channel = 0; channel < 3; channel += 1) {
      const index = i * 4 + channel;
      pixels[index] = dark ? source[index] + (255 - source[index]) * 0.82 : source[index] * 0.28;
    }
  }
  return { pixels, edge: false };
}

// The browser has already loaded the picture. No extra download, no server-side URL fetching.
// CORS-tainted canvases and unsupported formats are handled by a non-destructive outline.
export function pictureVariants(image) {
  const edgeOnly = { dark: { edge: true }, light: { edge: true } };
  try {
    const scale = Math.min(1, 192 / Math.max(image.naturalWidth || 0, image.naturalHeight || 0));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx || !image.naturalWidth || !image.naturalHeight) return edgeOnly;
    ctx.drawImage(image, 0, 0, width, height);
    const original = ctx.getImageData(0, 0, width, height);
    return Object.fromEntries(
      ["dark", "light"].map((mode) => {
        const { pixels, edge } = readablePixels(original.data, width, height, mode);
        if (!pixels) return [mode, { edge }];
        const variant = ctx.createImageData(width, height);
        variant.data.set(pixels);
        ctx.putImageData(variant, 0, 0);
        return [mode, { url: canvas.toDataURL("image/png"), edge }];
      }),
    );
  } catch {
    return edgeOnly;
  }
}
