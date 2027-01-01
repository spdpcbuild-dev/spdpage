import { expect, it } from "vitest";

import { columnsFor, placesFor, standardPlacesFor } from "./grid";

it("fills as few lines as the widest number allows", () => {
  expect(columnsFor(4, 70, 335)).toBe(4);
  expect(columnsFor(4, 95, 335)).toBe(2);
  expect(columnsFor(3, 95, 335)).toBe(3);
  expect(columnsFor(7, 78, 335)).toBe(4);
  expect(columnsFor(13, 100, 335)).toBe(3);
  expect(columnsFor(6, 90, 900)).toBe(6);
  expect(columnsFor(2, 400, 335)).toBe(1);
  expect(columnsFor(1, 400, 335)).toBe(1);
});

it("gives a long value more columns and leaves the others as they are", () => {
  expect(placesFor([90, 90, 90, 180, 90, 90], 335)).toEqual({ columns: 3, spans: [1, 1, 1, 2, 1, 3] });
  expect(placesFor([75, 75, 75, 85, 75, 90, 75], 335)).toEqual({ columns: 3, spans: [1, 1, 1, 1, 1, 1, 3] });
  expect(placesFor([90, 90, 90], 335)).toEqual({ columns: 3, spans: [1, 1, 1] });
  expect(placesFor([130, 130, 130], 335)).toEqual({ columns: 2, spans: [1, 1, 2] });
});

it("keeps the width of four columns where a tile like Plex may stand beside", () => {
  expect(placesFor([70, 70, 70, 75, 70], 430)).toEqual({ columns: 3, spans: [1, 1, 1, 1, 2] });
  expect(placesFor([70, 70, 70, 75, 70], 430, { four: true })).toEqual({ columns: 4, spans: [1, 1, 1, 1, 4] });
  expect(placesFor([90, 90, 90, 90, 90], 335, { four: true }).columns).toBe(3);
  expect(placesFor([70, 70, 70], 430, { four: true }).columns).toBe(3);
});

it("leaves no hole in the last line", () => {
  const same = (count) => Array(count).fill(80);
  expect(placesFor(same(7), 430)).toEqual({ columns: 4, spans: [1, 1, 1, 1, 1, 1, 2] });
  expect(placesFor([...same(4), 100, ...same(5)], 430).spans.slice(-2)).toEqual([2, 2]);
  expect(placesFor(same(9), 590)).toEqual({ columns: 5, spans: [1, 1, 1, 1, 1, 1, 1, 1, 2] });
});

it("gives qBittorrent three equal count tiles and two equal transfer tiles", () => {
  expect(placesFor([72, 70, 90, 95, 92], 335, { grouped: "qbittorrent" })).toEqual({
    columns: 6,
    spans: [2, 2, 2, 3, 3],
  });
  expect(placesFor([72, 70, 90, 95, 92], 220, { grouped: "qbittorrent" }).columns).not.toBe(6);
  expect(placesFor([72, 70, 90, 95, 92], 550, { grouped: "qbittorrent" })).toEqual({
    columns: 5,
    spans: [1, 1, 1, 1, 1],
  });
});
it("gives HBM four results over three equal infrastructure tiles", () => {
  expect(placesFor([60, 75, 65, 60, 60, 70, 105], 335, { grouped: "hbm" })).toEqual({
    columns: 12,
    spans: [3, 3, 3, 3, 4, 4, 4],
  });
  expect(placesFor([60, 75, 65, 60, 60, 70, 105], 240, { grouped: "hbm" }).columns).not.toBe(12);
});

it("keeps seven HBM counters in identical semantic rows at phone and desktop card widths", () => {
  const hbm = { grouped: "hbm" };
  const wanted = { columns: 12, spans: [3, 3, 3, 3, 4, 4, 4] };
  for (const width of [280, 320, 335, 430, 550, 900]) expect(standardPlacesFor(7, width, hbm)).toEqual(wanted);
  expect(standardPlacesFor(7, 240, hbm)).toEqual({ columns: 6, spans: [2, 2, 2, 3, 3, 3, 3] });
  expect(standardPlacesFor(4, 335, hbm)).toEqual({ columns: 4, spans: [1, 1, 1, 1] });
});

it("uses equal balanced rows and preserves deliberately grouped standard widgets", () => {
  expect(standardPlacesFor(5, 335)).toEqual({ columns: 6, spans: [2, 2, 2, 3, 3] });
  expect(standardPlacesFor(7, 335)).toEqual({ columns: 12, spans: [3, 3, 3, 3, 4, 4, 4] });
  expect(standardPlacesFor(13, 335, { grouped: "tailscale" })).toEqual({
    columns: 6,
    spans: [2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3],
  });
  expect(standardPlacesFor(4, 335, { grouped: "netdata" })).toEqual({ columns: 4, spans: [1, 1, 1, 1] });
  expect(standardPlacesFor(5, 335, { grouped: "qbittorrent" })).toEqual({ columns: 6, spans: [2, 2, 2, 3, 3] });
  expect(standardPlacesFor(5, 550, { grouped: "qbittorrent" })).toEqual({ columns: 5, spans: [1, 1, 1, 1, 1] });
  expect(standardPlacesFor(3, 70)).toEqual({ columns: 1, spans: [1, 1, 1] });
});
