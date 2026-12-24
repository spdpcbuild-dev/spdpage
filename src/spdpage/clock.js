import { useAppearance } from "./context";

// 12 or 24 hours for every clock on the page; "auto" leaves it to the language and to widgets.yaml.
const cycles = { 24: { hour12: undefined, hourCycle: "h23" }, 12: { hour12: undefined, hourCycle: "h12" } };
const none = {};

export default function useClock() {
  const { active, appearance } = useAppearance();
  return (active && cycles[appearance?.clock]) || none;
}
