import { json, keep } from "./ask";
import { kumaData, publicIncidentHistory } from "./kuma-data";
import { kumaEnabled } from "./kuma-settings";

import { MINUTE, ReaderError } from "spdpage/gaming/reader";

export const uptimekuma = {
  async read(widget) {
    // Official public endpoints only. No account login, write operation or private /socket.io API.
    const slug = encodeURIComponent(String(widget.slug ?? "default").trim());
    if (!slug) throw new ReaderError("address");
    const page = await keep(widget, `kuma:page:${slug}`, 5 * MINUTE, () => json(widget, `/api/status-page/${slug}`));
    const heartbeat = await keep(widget, `kuma:heartbeat:${slug}`, MINUTE, () =>
      json(widget, `/api/status-page/heartbeat/${slug}`),
    );
    if (
      !Array.isArray(page?.publicGroupList) ||
      !heartbeat?.heartbeatList ||
      typeof heartbeat.heartbeatList !== "object"
    )
      throw new ReaderError("down");
    const data = kumaData(page, heartbeat, widget);
    if (kumaEnabled(widget, "kumaIncidentHistory")) {
      // Only the first public history page, independently of the active incidents panel.
      const history = await keep(widget, `kuma:incidents:${slug}`, 5 * MINUTE, () =>
        json(widget, `/api/status-page/${slug}/incident-history`),
      ).catch(() => null);
      data.incidentHistory = publicIncidentHistory(history);
    }
    return data;
  },
};
