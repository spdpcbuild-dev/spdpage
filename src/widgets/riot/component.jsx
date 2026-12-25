import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import GamingTile from "spdpage/gaming/tile";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["rank", "lp", "winRate", "level", "matches", "flex"];
const DEFAULT_FIELDS = ["rank", "lp", "winRate", "level"];
export const KEY_PAGE = "https://developer.riotgames.com";

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 120000 });
  if (error) return <Container service={service} error={error} />;

  const number = (value) => (Number.isFinite(value) ? t("common.number", { value }) : "-");
  const numbers = data?.numbers;
  const values = data?.player && {
    rank: numbers?.rank ?? "-",
    lp: number(numbers?.lp),
    winRate: Number.isFinite(numbers?.winRate)
      ? t("common.percent", { value: numbers.winRate, maximumFractionDigits: 1 })
      : "-",
    level: number(numbers?.level),
    matches: number(numbers?.matches),
    flex: numbers?.flex ?? "-",
  };
  const shown = data?.player && {
    ...data,
    games: data.games.map((game) => ({
      ...game,
      note: `${game.queue} · ${t("common.relativeDate", { value: game.last })}`,
      detail: `${t(`riot.${game.result}`)} ${game.kills}/${game.deaths}/${game.assists}`,
    })),
    // Riot does not tell who is online, so a friend outside a match shows the rank.
    people: data.people && {
      ...data.people,
      list: data.people.list.map((person) => ({ ...person, state: person.game ? null : person.rank })),
    },
  };
  return (
    <GamingTile
      service={service}
      data={shown ?? data}
      texts="riot"
      fields={FIELDS}
      values={values}
      keyPage={KEY_PAGE}
    />
  );
}
