import { expect, it } from "vitest";
import {
  compactPeanutDefaults,
  peanutFieldById,
  peanutFieldSelection,
  peanutFields,
  peanutLabel,
  peanutReading,
  selectedCompactPeanutFields,
  selectedPeanutFields,
} from "./peanut-fields";

const field = (id, reading, locale = "en") => peanutReading(reading, peanutFieldById[id], locale);

it("uses model-reported values and correct units, preserving genuine zero", () => {
  expect(field("battery.runtime", { "battery.runtime": "3661" })).toBe("1 hr 1 min 1 sec");
  expect(field("input.voltage", { input_voltage: "229.5" }, "pl")).toBe("229,5 V");
  expect(field("ups.realpower", { "ups.realpower": 0 })).toBe("0 W");
  expect(field("ups.realpower", { "ups.power": 60 })).toBeNull();
  expect(field("ups.power.nominal", { "ups.power.nominal": "850" })).toBe("850 VA");
  expect(field("ups.temperature", { "ups.temperature": -2 })).toBe("-2 °C");
  expect(field("device.model", { "ups.model": "UPS X" })).toBe("UPS X");
  for (const value of [undefined, null, "", "N/A", "NaN", true, Infinity, "123abc", -1])
    expect(field("battery.runtime", { "battery.runtime": value })).toBeNull();
});

it("supports independent, persistent switches and all six languages", () => {
  const ids = peanutFields.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).not.toContain("ambient.temperature");
  expect(ids).not.toContain("ambient.humidity");
  for (const id of [
    "battery.runtime",
    "ups.status",
    "ups.realpower",
    "ups.power",
    "ups.power.nominal",
    "input.current",
    "input.frequency",
    "output.frequency",
    "battery.temperature",
    "device.model",
    "device.mfr",
  ])
    expect(ids).toContain(id);
  for (const { label } of peanutFields) {
    expect(label).toHaveLength(6);
    for (const language of ["en", "pl", "de", "es", "fr", "it"]) expect(peanutLabel(label, language)).toBeTruthy();
  }
  expect(selectedPeanutFields(undefined)).not.toContain("device.serial");
  expect(selectedPeanutFields(peanutFieldSelection("none", "battery.runtime", true))).toEqual(["battery.runtime"]);
  expect(peanutFieldSelection("battery.runtime", "battery.runtime", false)).toBe("none");
  expect(selectedCompactPeanutFields(undefined)).toEqual(compactPeanutDefaults);
  expect(selectedCompactPeanutFields('["peanut.ups_status"]')).toEqual(["ups_status"]);
  expect(selectedCompactPeanutFields([])).toEqual([]);
});
