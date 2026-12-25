import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import GamingTile from "spdpage/gaming/tile";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["battles", "wins", "damage", "rating", "frags", "survived"];
const DEFAULT_FIELDS = ["battles", "wins", "damage", "rating"];
export const KEY_PAGE = "https://developers.wargaming.net/applications/";

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 300000 });
  if (error) return <Container service={service} error={error} />;

  const show = (kind, options) => (value) =>
    Number.isFinite(value) ? t(`common.${kind}`, { value, maximumFractionDigits: 1, ...options }) : "-";
  const [number, percent] = [show("number"), show("percent")];
  const numbers = data?.numbers;
  const values = data?.player && {
    battles: number(numbers?.battles),
    wins: percent(numbers?.wins),
    damage: number(numbers?.damage),
    rating: number(numbers?.rating),
    frags: number(numbers?.frags),
    survived: percent(numbers?.survived),
  };
  const shown = data?.player && {
    ...data,
    games: data.games.map((game) => ({
      ...game,
      note: [
        t("wargaming.count", { count: number(game.battles) }),
        game.last && t("common.relativeDate", { value: game.last }),
      ]
        .filter(Boolean)
        .join(" · "),
      detail: percent(game.winRate),
    })),
  };
  return (
    <GamingTile
      service={service}
      data={shown ?? data}
      texts="wargaming"
      fields={FIELDS}
      values={values}
      keyPage={KEY_PAGE}
      gamesTitle={data?.recent ? "recent" : "most"}
    />
  );
}
