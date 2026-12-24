import { DateTime } from "luxon";
import { MdCheckCircleOutline } from "react-icons/md";

import useClock from "../clock";
import useText from "../text";

function Row({ event, colorVariants, language, day, time }) {
  const hours = useClock();
  const content = (
    <>
      <time dateTime={event.date.toISODate()}>
        {day && event.date.setLocale(language).toLocaleString({ weekday: "short", day: "numeric", month: "short" })}
      </time>
      <i className={colorVariants[event.color] ?? "bg-gray-500"} aria-hidden="true" />
      <span>
        {event.title}
        {event.additional && <small>{event.additional}</small>}
      </span>
      {event.isCompleted && <MdCheckCircleOutline aria-hidden="true" />}
      {time && <small>{event.date.setLocale(language).toLocaleString({ ...DateTime.TIME_24_SIMPLE, ...hours })}</small>}
    </>
  );
  return (
    <li>
      {event.url ? (
        <a href={event.url} target="_blank" rel="noopener noreferrer">
          {content}
        </a>
      ) : (
        <div>{content}</div>
      )}
    </li>
  );
}

// Beside the month: the chosen day, if it is not today, and everything that is still to come.
export default function Upcoming({ events, showDate, currentDate, widget, colorVariants }) {
  const text = useText();
  if (!showDate) return null;
  const language = text.language;
  const sorted = Object.values(events).sort((a, b) => a.date - b.date);
  const today = currentDate.startOf("day");
  const chosen = showDate.toISODate();
  const limit = widget?.maxEvents ?? 10;
  const next = sorted.filter((event) => event.date.startOf("day") >= today).slice(0, limit);
  const onDay = sorted.filter((event) => event.date.toISODate() === chosen).slice(0, limit);
  const row = (event, day) => (
    <Row
      key={`${event.title}-${event.date.ts}-${event.additional}`}
      event={event}
      colorVariants={colorVariants}
      language={language}
      day={day}
      time={widget?.showTime}
    />
  );

  return (
    <div className="sp-upcoming">
      {chosen !== today.toISODate() && (
        <>
          <h3>{showDate.setLocale(language).toLocaleString({ weekday: "long", day: "numeric", month: "long" })}</h3>
          {onDay.length > 0 ? <ul>{onDay.map((event) => row(event, false))}</ul> : <p>{text("nothingPlanned")}</p>}
        </>
      )}
      <h3>{text("upcoming")}</h3>
      {next.length > 0 ? (
        <ul>
          {next.map((event, index) =>
            row(event, index === 0 || next[index - 1].date.toISODate() !== event.date.toISODate()),
          )}
        </ul>
      ) : (
        <p>{text("nothingPlanned")}</p>
      )}
    </div>
  );
}
