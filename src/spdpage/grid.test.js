import { expect, it } from "vitest";

import { columnsFor, placesFor } from "./grid";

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
