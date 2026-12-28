import { useEffect, useState } from "react";
import { MdCheckCircleOutline, MdWarningAmber } from "react-icons/md";

import { request } from "../context";
import { useEditor } from "../editor-context";
import useText from "../text";

const alertsUrl = "/api/spdpage/alerts";
const discoveryUrl = "/api/spdpage/discovery";

// These are informational GETs only. The existing settings pages retain all
// settings, scan, proposal and restore controls; no notification mutates data.
function useNotifications(url, field, onUnauthorized) {
  const [state, setState] = useState({ items: null, error: false });
  useEffect(() => {
    let live = true;
    let pending = false;
    const refresh = async () => {
      if (pending) return;
      pending = true;
      try {
        const response = await request(url);
        if (!live) return;
        if (response.status === 401) {
          setState({ items: null, error: true });
          await onUnauthorized?.();
          return;
        }
        const items = field === "active" ? response.data?.status?.active : response.data?.notices;
        if (!response.ok || !Array.isArray(items)) throw new Error("load");
        setState({ items, error: false });
      } catch {
        if (live) setState({ items: null, error: true });
      } finally {
        pending = false;
      }
    };
    void refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [url, field, onUnauthorized]);
  return state;
}

function NotificationList({ title, state, empty, children }) {
  const text = useText();
  return (
    <section className="sp-notification-section" aria-label={title} aria-busy={!state.items && !state.error}>
      <h3>
        <span>{title}</span>
        {state.items && <b className="sp-notification-count">{state.items.length}</b>}
      </h3>
      {state.error && (
        <p className="sp-alert" role="alert">
          {text("offline")}
        </p>
      )}
      {!state.items && !state.error && (
        <p role="status" className="sp-hint">
          {text("notificationLoading")}
        </p>
      )}
      {state.items?.length === 0 && <p className="sp-hint">{empty}</p>}
      {state.items?.length > 0 && <ul className="sp-notification-list">{children}</ul>}
    </section>
  );
}

// Existing active-alert API exposes a localized sentence. A colon followed by
// whitespace marks a host heading; retain the exact message if no heading exists.
function problemParts(line) {
  const split = line.indexOf(": ");
  if (split < 0) return [line.trim(), ""];
  return [line.slice(0, split).trim(), line.slice(split + 2).trim()];
}

export default function NotificationsView() {
  const text = useText();
  const { load } = useEditor();
  const problems = useNotifications(alertsUrl, "active", load);
  const events = useNotifications(discoveryUrl, "notices", load);

  return (
    <div className="sp-notifications">
      <p className="sp-hint">{text("notificationOverviewHelp")}</p>
      <NotificationList title={text("alertsNow")} state={problems} empty={text("notificationNoProblems")}>
        {problems.items?.map((line, index) => {
          const [name, detail] = problemParts(String(line));
          return (
            <li key={`${line}-${index}`} className="sp-notification-row" data-kind="problem">
              <MdWarningAmber aria-hidden="true" />
              <div>
                <b>{name}</b>
                {detail && <p>{detail}</p>}
              </div>
            </li>
          );
        })}
      </NotificationList>
      <NotificationList
        title={text("notificationAutomationEvents")}
        state={events}
        empty={text("notificationNoEvents")}
      >
        {events.items?.map(({ id, name, group, created }, index) => (
          <li key={`${id}-${created ?? index}`} className="sp-notification-row" data-kind="event">
            <MdCheckCircleOutline aria-hidden="true" />
            <div>
              <b>
                {text("discoveryAdded")}: {name}
              </b>
              {group && (
                <p>
                  {text("group")}: {group}
                </p>
              )}
            </div>
          </li>
        ))}
      </NotificationList>
      <p className="sp-hint">{text("notificationReadOnlyHint")}</p>
    </div>
  );
}
