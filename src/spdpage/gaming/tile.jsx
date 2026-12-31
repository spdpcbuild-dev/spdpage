// The common look of the tiles of game networks: the player, numbers, people and recently played games.
import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import { useState } from "react";

import { useBasic } from "../extended/full";

import { List } from "./list";

function Picture({ src, name, round }) {
  const [broken, setBroken] = useState(null);
  return src && broken !== src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      data-round={round}
      onError={() => setBroken(src)}
    />
  ) : (
    <i aria-hidden="true" data-round={round}>
      {name?.[0]}
    </i>
  );
}

function Person({ person, main, texts }) {
  const { t } = useTranslation();
  const withPlatform = (words) => [words, person.platform].filter(Boolean).join(" · ");
  let state = t(`${texts}.offline`);
  if (person.state) ({ state } = person);
  else if (person.game) state = withPlatform(t(`${texts}.plays`, { game: person.game.name }));
  else if (person.online) state = withPlatform(t(`${texts}.online`));
  else if (person.seen) state = t(`${texts}.seen`, { when: t("common.relativeDate", { value: person.seen }) });
  return (
    <li className="gaming-person" data-main={main} data-online={person.online ?? "unknown"} title={state}>
      <span className="gaming-avatar">
        <Picture src={person.avatar} name={person.name} round />
      </span>
      <span className="gaming-words">
        <b>
          {person.name ?? "-"}
          {person.clan && ` [${person.clan}]`}
        </b>
        <small>{state}</small>
      </span>
      {person.game?.image && <Picture src={person.game.image} />}
    </li>
  );
}

export function useHours(texts) {
  const { t } = useTranslation();
  return (minutes) =>
    minutes < 60
      ? t(`${texts}.minutes`, { count: minutes })
      : t(`${texts}.hours`, { count: t("common.number", { value: Math.round(minutes / 60) }) });
}

// `children` stand between the numbers and the lists. `texts` is the group of texts, `fields` all numbers in their order, `values` the numbers once they are known.
export default function GamingTile({
  service,
  data,
  texts,
  fields,
  values,
  keyPage,
  gamesTitle = "recent",
  peopleTitle = "people",
  children,
}) {
  const { t } = useTranslation();
  const hours = useHours(texts);
  const basic = useBasic();
  const pictures = data?.games?.some(({ image }) => image);
  const newKey = (
    <a href={keyPage} target="_blank" rel="noreferrer">
      {t(`${texts}.newKey`)}
    </a>
  );
  if (data?.problem) {
    return (
      <div className="gaming">
        <p className="gaming-note">
          {t(`${texts}.problem_${data.problem}`)} {data.problem === "key" && newKey}
        </p>
      </div>
    );
  }
  return (
    <div className="gaming">
      {data && (
        <ul className="gaming-player">
          <Person person={data.player} main texts={texts} />
        </ul>
      )}
      <Container service={service}>
        {fields.map((field) => (
          <Block key={field} label={`${texts}.${field}`} value={values?.[field]} />
        ))}
      </Container>
      {/* What every network has comes first, so the lines of tiles beside each other agree */}
      {!basic && children}
      {!basic && data?.games.length > 0 && (
        <>
          <h4>{t(`${texts}.${gamesTitle}`)}</h4>
          <List count={data.games.length}>
            {data.games.map((game) => (
              <li key={`${game.name}-${game.last}`} className="gaming-game" title={game.name}>
                {pictures && (
                  <span className="sp-picture">
                    <Picture src={game.image} name={game.name} />
                  </span>
                )}
                <span className="gaming-words">
                  <b>{game.name}</b>
                  {(game.note ?? game.last) && (
                    <small>{game.note ?? t("common.relativeDate", { value: game.last })}</small>
                  )}
                </span>
                {(game.detail || game.minutes > 0) && <small>{game.detail ?? hours(game.minutes)}</small>}
              </li>
            ))}
          </List>
        </>
      )}
      {!basic && data?.people && (
        <>
          <h4>{t(`${texts}.${peopleTitle}`)}</h4>
          {data.people.list.length > 0 ? (
            <List count={data.people.list.length}>
              {data.people.list.map((person) => (
                <Person key={person.id ?? person.name} person={person} texts={texts} />
              ))}
            </List>
          ) : (
            <p className="gaming-nobody">{t(`${texts}.nobody`)}</p>
          )}
          {data.people.unknown.length > 0 && (
            <p className="gaming-note">{t(`${texts}.unknown`, { names: data.people.unknown.join(", ") })}</p>
          )}
        </>
      )}
      {Number.isFinite(data?.keyDays) && data.keyDays <= 7 && (
        <p className="gaming-note">
          {t(`${texts}.keyEnds`, { count: data.keyDays })} {newKey}
        </p>
      )}
    </div>
  );
}
