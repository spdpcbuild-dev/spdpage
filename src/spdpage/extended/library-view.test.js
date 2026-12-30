import { describe, expect, it, vi } from "vitest";

vi.mock("next-i18next/pages", () => ({ useTranslation: () => ({}) }));

import { dayOf } from "./library-view";

describe("days of releases", () => {
  it("keeps the day of a film the same in every time zone", () => {
    const day = dayOf({ when: "2027-01-05T00:00:00Z" });
    expect([day.getFullYear(), day.getMonth(), day.getDate()]).toEqual([2027, 0, 5]);
  });
  it("puts an episode on the local day of its hour", () => {
    const when = new Date(2027, 0, 5, 23, 30).toISOString();
    expect(dayOf({ when, clock: true })).toEqual(new Date(2027, 0, 5));
  });
});
