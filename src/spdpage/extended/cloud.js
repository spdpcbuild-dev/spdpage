// Nextcloud and PhotoPrism: what changed in the files, what is in the calendar, photos of the day. Only reads.
import { MOST, PHOTOS } from "./amounts";
import { drop, image, json, keep, mixed } from "./ask";

import { HOUR, MINUTE, orNothing } from "spdpage/gaming/reader";

const THUMB = "tile_500"; // PhotoPrism makes this size in advance

// --- PhotoPrism
// One session serves all questions of an hour; a new one for each would fill the list of sessions of the account.
const sessionName = ({ username }) => `session:${username ?? ""}`;
const session = (widget) =>
  keep(widget, sessionName(widget), HOUR, async () => {
    const { username, password, key } = widget;
    const login = username && password ? { username, password } : { authToken: key ?? "" };
    const answer = await json(widget, "/api/v1/session", {
      body: login,
      headers: username && password ? {} : { Authorization: `Bearer ${key ?? ""}` },
    });
    return { token: answer.access_token ?? answer.id ?? key, preview: answer.config?.previewToken ?? "public" };
  });

// A session can end before its hour, for example when PhotoPrism starts again. Then it is opened anew, once.
async function signedIn(widget, work) {
  const used = await session(widget);
  try {
    return await work(used);
  } catch (error) {
    if (error.reason !== "key") throw error;
    // Many pictures can fail together; only the first of them ends the session.
    if ((await session(widget)) === used) drop(widget, sessionName(widget));
    return work(await session(widget));
  }
}

// Private photos, those in the archive and those that wait for a review stay out.
const search = (widget, query) =>
  signedIn(widget, async ({ token }) => {
    const found = await json(
      widget,
      `/api/v1/photos?${new URLSearchParams({ primary: "true", public: "true", quality: "3", ...query })}`,
      { headers: { Authorization: `Bearer ${token}`, "X-Auth-Token": token } },
    );
    return Array.isArray(found) ? found.filter(({ Hash }) => Hash) : [];
  });

const photoOf = ({ UID, Hash, Year, Type }) => ({
  id: UID ?? Hash,
  image: Hash,
  year: Year > 0 ? Year : null,
  ...(Type === "video" && { film: true }),
});

export const photoprism = {
  async read(widget) {
    const now = new Date();
    const [day, month] = [now.getDate(), now.getMonth() + 1];
    return keep(widget, `day:${widget.username ?? ""}:${now.getFullYear()}-${month}-${day}`, HOUR, async () => {
      const today = await search(widget, { q: `day:${day} month:${month}`, order: "newest", count: "500" });
      const years = Map.groupBy(
        today.filter(({ Year }) => Year > 0 && Year < now.getFullYear()),
        ({ Year }) => Year,
      );
      const memories = mixed([...years].sort(([a], [b]) => b - a).map(([, list]) => list));
      if (memories.length > 0) return { photos: memories.map(photoOf) };
      const some = await search(widget, { order: "random", count: String(PHOTOS) });
      return { photos: some.slice(0, PHOTOS).map(photoOf), random: true };
    });
  },
  image: (widget, hash) =>
    signedIn(widget, ({ preview }) =>
      image(widget, `/api/v1/t/${hash}/${encodeURIComponent(preview)}/${THUMB}`, { headers: { Accept: "image/*" } }),
    ),
  images: /^[\da-f]{40}$/i,
};

// --- Nextcloud
const FILES = 20;
const nextcloudGet = async (widget, path) => {
  const login = Buffer.from(`${widget.username}:${widget.password}`).toString("base64");
  const answer = await json(widget, `/ocs/v2.php/apps/${path}`, {
    headers: { Authorization: `Basic ${login}`, "OCS-APIRequest": "true" },
  });
  return answer.ocs?.data;
};
const webAddress = (link) => (/^https?:\/\//i.test(link ?? "") ? link : null);

export const nextcloud = {
  async read(widget) {
    // The token of the monitoring opens only the numbers; files and the calendar belong to an account.
    if (!widget.username || !widget.password) return { account: false };
    return keep(widget, `cloud:${widget.username}`, MINUTE, async () => {
      // An application that is switched off, or an older Nextcloud, leaves its list out.
      const [changes, calendar] = await Promise.all([
        orNothing(nextcloudGet(widget, `activity/api/v2/activity/files?format=json&limit=${FILES}`)),
        orNothing(nextcloudGet(widget, "dav/api/v1/events/upcoming?format=json")),
      ]);
      return {
        account: true,
        files: (Array.isArray(changes) ? changes : [])
          .filter(({ subject }) => subject)
          .map(({ activity_id: id, subject, datetime, link }) => ({
            id,
            name: subject,
            when: datetime ?? null,
            href: webAddress(link),
          })),
        events: (Array.isArray(calendar?.events) ? calendar.events : [])
          .filter(({ start }) => Number.isFinite(start))
          .sort((a, b) => a.start - b.start)
          .slice(0, MOST)
          .map(({ uri, start, summary, location, calendarAppUrl }) => ({
            id: `${uri}-${start}`,
            name: summary || null,
            about: location || null,
            when: start * 1000,
            href: webAddress(calendarAppUrl),
          })),
      };
    });
  },
};
