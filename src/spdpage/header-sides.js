export const sides = ["left", "center", "right"];

// Homepage's own rule, for widgets without a side of their own.
export const rightByDefault = ["weatherapi", "openweathermap", "weather", "openmeteo", "search", "datetime"];

export function sideOf(type, side, headerRow) {
  if (sides.includes(side)) return side;
  if (sides.includes(headerRow)) return headerRow; // chosen for the whole row in 1.0.0
  return rightByDefault.includes(type) ? "right" : "left";
}
