import { json } from "spdpage/extended/ask";
import { ReaderError } from "spdpage/gaming/reader";

const endpoints = { application: "/application", client: "/client", message: "/message" };
export async function readGotify(widget, endpoint) {
  if (!Object.hasOwn(endpoints, endpoint)) throw new ReaderError("denied");
  const data = await json(widget, endpoints[endpoint], { headers: { "X-Gotify-Key": widget.key } });
  if (endpoint !== "message") {
    if (!Array.isArray(data)) throw new ReaderError("denied");
    return { count: data.length };
  }
  if (!Array.isArray(data?.messages)) throw new ReaderError("denied");
  // Aggregate only. Never return message text/title/extras, app/client tokens,
  // IDs, exact timestamps, or the potentially credential-bearing paging URL.
  const messages = data.messages;
  const priorities = new Map();
  const apps = new Set();
  const now = Date.now();
  let timeCount = 0,
    last24 = 0,
    last7 = 0;
  messages.forEach((entry) => {
    if (Number.isSafeInteger(entry.priority)) priorities.set(entry.priority, (priorities.get(entry.priority) ?? 0) + 1);
    if (Number.isSafeInteger(entry.appid)) apps.add(entry.appid);
    const date = typeof entry.date === "string" ? Date.parse(entry.date) : NaN;
    if (Number.isFinite(date) && date <= now) {
      timeCount += 1;
      if (date >= now - 24 * 60 * 60 * 1000) last24 += 1;
      if (date >= now - 7 * 24 * 60 * 60 * 1000) last7 += 1;
    }
  });
  return {
    count: messages.length,
    ...(typeof data.paging?.next === "string" ? { more: Boolean(data.paging.next) } : {}),
    priorities: [...priorities.entries()].sort((a, b) => a[0] - b[0]).map(([priority, count]) => ({ priority, count })),
    ...(timeCount === messages.length ? { last24, last7 } : {}),
    ...(messages.every((entry) => Number.isSafeInteger(entry.appid)) ? { apps: apps.size } : {}),
  };
}
