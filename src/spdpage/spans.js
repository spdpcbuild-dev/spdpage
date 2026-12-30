// How long and when: "12 min", "2 h 5 min", "3 d 4 h" and "03:12–03:24".
export function lasted(minutes) {
  const all = Math.max(1, Math.round(minutes));
  if (all < 60) return `${all} min`;
  const [hours, rest] = [Math.floor(all / 60), all % 60];
  if (hours < 24) return rest ? `${hours} h ${rest} min` : `${hours} h`;
  return hours % 24 ? `${Math.floor(hours / 24)} d ${hours % 24} h` : `${hours / 24} d`;
}

export function spanOf(from, to, language, clock = {}, now = new Date()) {
  const [start, end] = [new Date(from), new Date(to)];
  const time = (date) => date.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit", ...clock });
  const day = (date) => date.toLocaleDateString(language, { day: "numeric", month: "short" });
  const same = start.toDateString() === end.toDateString();
  if (same) return `${end.toDateString() === now.toDateString() ? "" : `${day(start)}, `}${time(start)}–${time(end)}`;
  return `${day(start)}, ${time(start)} – ${day(end)}, ${time(end)}`;
}
