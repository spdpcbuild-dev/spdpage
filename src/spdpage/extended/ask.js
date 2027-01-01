// What the readers of the extended tiles share: questions to an application, a short memory and small helpers.
import { PHOTOS } from "./amounts";

import { askLocal, baseOf, checked, jsonOf } from "spdpage/gaming/local";
import { createNetwork, mark } from "spdpage/gaming/reader";

const network = createNetwork();
export const { forget } = network;
export { ITEMS } from "./amounts";

const ask = async (widget, path, { headers, body, strictTLS = false } = {}) =>
  askLocal(`${baseOf(widget.url)}${path}`, {
    strictTLS,
    headers: { Accept: "application/json", ...headers, ...(body && { "Content-Type": "application/json" }) },
    ...(body && { method: "POST", body: JSON.stringify(body) }),
  });
export const json = async (...parameters) => jsonOf(await ask(...parameters));
export const image = async (...parameters) => checked(await ask(...parameters));

const idOf = (widget, name) => `${mark(`${widget.url}|${widget.key}`)}:${name}`;
export const keep = (widget, name, life, work) => network.remember(idOf(widget, name), life, work);
export const drop = (widget, name) => network.drop(idOf(widget, name));

// Photos of a day, a list for each year: one of each year first, then more of them.
export const mixed = (years) =>
  Array.from({ length: Math.min(PHOTOS, Math.max(0, ...years.map((list) => list.length))) }, (_, index) =>
    years.map((list) => list[index]).filter(Boolean),
  )
    .flat()
    .slice(0, PHOTOS);

export const two = (number) => String(number).padStart(2, "0");
export const episode = (season, number) =>
  Number.isFinite(season) && Number.isFinite(number) ? `S${two(season)}E${two(number)}` : null;
export const words = (...parts) => parts.filter(Boolean).join(" · ") || null;
export const share = (part, whole) => (whole > 0 ? Math.min(100, (100 * (part ?? 0)) / whole) : null);
