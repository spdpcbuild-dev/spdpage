import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import { pictureColumns, useWidth } from "spdpage/gaming/list";
import GamingTile from "spdpage/gaming/tile";

import { FIELDS, numbersFor } from "./player";

import useWidgetAPI from "utils/proxy/use-widget-api";

const ALL = Object.values(FIELDS).flat();
const CLASSES = ["barbarian", "crusader", "demon-hunter", "monk", "necromancer", "witch-doctor", "wizard"];
export const KEY_PAGE = "https://develop.battle.net/access/clients";

function Pictures({ list, kind }) {
  const [area, width] = useWidth();
  return (
    list.length > 0 && (
      <div
        className="gaming-gear"
        data-kind={kind}
        ref={area}
        style={width > 0 ? { "--sp-columns": pictureColumns(list.length, width) } : undefined}
      >
        {list.map(({ name, color, image }, i) => (
          <span key={`${name}-${i}`} title={name} data-color={color}>
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt={name} loading="lazy" referrerPolicy="no-referrer" />
            ) : (
              name[0]
            )}
          </span>
        ))}
      </div>
    )
  );
}

function Hero({ hero, about }) {
  const { t, i18n } = useTranslation();
  const short = new Intl.NumberFormat(i18n?.language, { notation: "compact", maximumFractionDigits: 1 });
  const stats = hero.stats.filter(([, value]) => value);
  return (
    <section className="gaming-hero">
      <h4>
        <a href={hero.page} target="_blank" rel="noreferrer">
          {hero.name}
        </a>
        <small>{about}</small>
      </h4>
      {stats.length > 0 && (
        <dl>
          {stats.map(([name, value]) => (
            <div key={name}>
              <dt>{t(`battlenet.${name}`)}</dt>
              <dd>{short.format(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      <Pictures list={hero.skills} kind="skills" />
      <Pictures list={hero.items} kind="items" />
    </section>
  );
}

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const { data, error } = useWidgetAPI(configuredService.widget, "summary", undefined, { refreshInterval: 300000 });
  const { widget } = configuredService;
  const service = {
    ...configuredService,
    widget: { ...widget, fields: numbersFor(data?.game, widget.fields) },
  };
  if (error) return <Container service={service} error={error} />;

  const show = (value) => (Number.isFinite(value) ? t("common.number", { value }) : (value ?? "-"));
  const values = data?.player && Object.fromEntries(ALL.map((name) => [name, show(data.numbers[name])]));
  const level = (value) => t("battlenet.onLevel", { level: value });
  const words = (...parts) => parts.filter(Boolean).join(" · ");
  // Hard spaces keep "1 year ago" in one line
  const when = (value) => value && t("common.relativeDate", { value }).replace(/ /g, "\u00a0");
  const aboutHero = (hero) =>
    words(
      CLASSES.includes(hero.kind) ? t(`battlenet.${hero.kind}`) : hero.kind,
      hero.hardcore && t("battlenet.hardcore"),
      hero.seasonal && t("battlenet.seasonal"),
    );
  const detailOf = {
    wow: ({ key }) => `+${key}`,
    d3: (hero) => level(hero.level),
    sc2: ({ result }) =>
      ["WIN", "LOSS", "TIE"].includes(result?.toUpperCase()) ? t(`battlenet.${result.toLowerCase()}`) : "",
  };
  const withKind = (person) => ({
    ...person,
    state: words(
      person.kind,
      person.level && level(person.level),
      person.paragon && `${t("battlenet.paragon")} ${show(person.paragon)}`,
      when(person.seen),
    ),
  });
  const shown = data?.player && {
    ...data,
    player: data.game === "wow" ? withKind({ ...data.player, level: null }) : data.player,
    people: data.people && { ...data.people, list: data.people.list.map(withKind) },
    games: data.games.map((game) => ({
      ...game,
      note: words(data.game === "d3" ? aboutHero(game) : game.kind, when(game.last)),
      detail: detailOf[data.game](game),
    })),
  };
  return (
    <GamingTile
      service={service}
      data={shown ?? data}
      texts="battlenet"
      fields={ALL}
      values={values}
      keyPage={KEY_PAGE}
      gamesTitle={data?.hero ? "list_d3more" : `list_${data?.game ?? "wow"}`}
      peopleTitle={data?.game === "d3" ? "people_d3" : "people"}
    >
      {data?.hero && <Hero hero={data.hero} about={words(aboutHero(data.hero), level(data.hero.level))} />}
    </GamingTile>
  );
}
