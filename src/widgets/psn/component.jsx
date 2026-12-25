import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["level", "progress", "platinum", "gold", "silver", "bronze", "trophies", "plus", "friends"];
const DEFAULT_FIELDS = ["level", "platinum", "trophies", "plus"];
export const KEY_PAGE = "https://ca.account.sony.com/api/v1/ssocookie";

function Picture({ src, round }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" data-round={round} />
  ) : (
    <i aria-hidden="true" data-round={round} />
  );
}

function useWhat(person) {
  const { t } = useTranslation();
  if (person.game) return [t("psn.plays", { game: person.game.name }), person.platform].filter(Boolean).join(" · ");
  if (person.online) return [t("psn.online"), person.platform].filter(Boolean).join(" · ");
  if (person.seen) return t("psn.seen", { when: t("common.relativeDate", { value: person.seen }) });
  return t("psn.offline");
}

function Person({ person, main }) {
  const state = useWhat(person);
  return (
    <li className="psn-person" data-main={main} data-online={person.online}>
      <span className="psn-avatar">
        <Picture src={person.avatar} round />
      </span>
      <span className="psn-words">
        <b>{person.name ?? "PlayStation"}</b>
        <small>{state}</small>
      </span>
      {person.game?.image && <Picture src={person.game.image} />}
    </li>
  );
}

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 60000 });

  if (error) return <Container service={service} error={error} />;
  if (data?.problem) {
    return (
      <div className="psn">
        <p className="psn-note">
          {t(`psn.problem_${data.problem}`)}{" "}
          {data.problem === "key" && (
            <a href={KEY_PAGE} target="_blank" rel="noreferrer">
              {t("psn.newKey")}
            </a>
          )}
        </p>
      </div>
    );
  }

  const number = (value) => (Number.isFinite(value) ? t("common.number", { value }) : "-");
  const values = data && {
    level: number(data.trophies?.level),
    progress: Number.isFinite(data.trophies?.progress) ? t("common.percent", { value: data.trophies.progress }) : "-",
    platinum: number(data.trophies?.platinum),
    gold: number(data.trophies?.gold),
    silver: number(data.trophies?.silver),
    bronze: number(data.trophies?.bronze),
    trophies: number(data.trophies?.total),
    plus: data.player.plus === null ? "-" : t(data.player.plus ? "psn.yes" : "psn.no"),
    friends: number(data.people?.online),
  };
  const hours = (minutes) =>
    minutes < 60 ? t("psn.minutes", { count: minutes }) : t("psn.hours", { count: Math.round(minutes / 60) });

  return (
    <div className="psn">
      {data && (
        <ul>
          <Person person={data.player} main />
        </ul>
      )}
      <Container service={service}>
        {FIELDS.map((field) => (
          <Block key={field} label={`psn.${field}`} value={values?.[field]} />
        ))}
      </Container>
      {data?.people && (
        <>
          <h4>{t("psn.people")}</h4>
          {data.people.list.length > 0 ? (
            <ul>
              {data.people.list.map((person) => (
                <Person key={person.name} person={person} />
              ))}
            </ul>
          ) : (
            <p>{t("psn.nobody")}</p>
          )}
          {data.people.unknown.length > 0 && (
            <p className="psn-note">{t("psn.unknown", { names: data.people.unknown.join(", ") })}</p>
          )}
        </>
      )}
      {data?.games.length > 0 && (
        <>
          <h4>{t("psn.recent")}</h4>
          <ul>
            {data.games.map((game) => (
              <li key={`${game.name}-${game.last}`} className="psn-game">
                <Picture src={game.image} />
                <span className="psn-words">
                  <b>{game.name}</b>
                  {game.last && <small>{t("common.relativeDate", { value: game.last })}</small>}
                </span>
                {game.minutes > 0 && <small>{hours(game.minutes)}</small>}
              </li>
            ))}
          </ul>
        </>
      )}
      {data && data.keyDays <= 7 && (
        <p className="psn-note">
          {t("psn.keyEnds", { count: data.keyDays })}{" "}
          <a href={KEY_PAGE} target="_blank" rel="noreferrer">
            {t("psn.newKey")}
          </a>
        </p>
      )}
    </div>
  );
}
