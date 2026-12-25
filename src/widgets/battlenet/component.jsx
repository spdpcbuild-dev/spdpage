import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import GamingTile from "spdpage/gaming/tile";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

// Each game has its own numbers; without a choice the tile shows those of the game it reads.
const FIELDS = {
  wow: ["level", "itemLevel", "achievements", "mythic"],
  d3: ["paragon", "season", "elites", "heroes"],
  sc2: ["league", "matches", "seasonMatches", "points"],
};
const ALL = Object.values(FIELDS).flat();
export const KEY_PAGE = "https://develop.battle.net/access/clients";

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const { data, error } = useWidgetAPI(configuredService.widget, "summary", undefined, { refreshInterval: 300000 });
  const service = withWidgetFields(configuredService, FIELDS[data?.game] ?? FIELDS.wow);
  if (error) return <Container service={service} error={error} />;

  const show = (value) => (Number.isFinite(value) ? t("common.number", { value }) : (value ?? "-"));
  const values = data?.player && Object.fromEntries(ALL.map((name) => [name, show(data.numbers[name])]));
  const level = (value) => t("battlenet.onLevel", { level: value });
  const words = (...parts) => parts.filter(Boolean).join(" · ");
  const when = (value) => value && t("common.relativeDate", { value });
  const detailOf = {
    wow: ({ key }) => `+${key}`,
    d3: (hero) => level(hero.level),
    sc2: ({ result }) =>
      ["WIN", "LOSS", "TIE"].includes(result?.toUpperCase()) ? t(`battlenet.${result.toLowerCase()}`) : "",
  };
  const withKind = (person) => ({
    ...person,
    state: words(person.kind, person.level && level(person.level), when(person.seen)),
  });
  const shown = data?.player && {
    ...data,
    player: data.game === "wow" ? withKind({ ...data.player, level: null }) : data.player,
    people: data.people && { ...data.people, list: data.people.list.map(withKind) },
    games: data.games.map((game) => ({
      ...game,
      note: words(game.kind, when(game.last)),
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
      gamesTitle={`list_${data?.game ?? "wow"}`}
    />
  );
}
