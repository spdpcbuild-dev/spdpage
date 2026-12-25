import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import GamingTile from "spdpage/gaming/tile";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["points", "rank", "mastered", "beaten", "softcore", "truePoints"];
const DEFAULT_FIELDS = ["points", "rank", "mastered", "beaten"];
export const KEY_PAGE = "https://retroachievements.org/settings";

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 300000 });
  if (error) return <Container service={service} error={error} />;

  const number = (value) => (Number.isFinite(value) ? t("common.number", { value }) : "-");
  const numbers = data?.numbers;
  const values = data?.player && {
    points: number(numbers?.points),
    rank: number(numbers?.rank),
    mastered: number(numbers?.mastered),
    beaten: number(numbers?.beaten),
    softcore: number(numbers?.softcore),
    truePoints: number(numbers?.truePoints),
  };
  const shown = data?.player && {
    ...data,
    games: data.games.map((game) => ({
      ...game,
      note: [game.system, game.last && t("common.relativeDate", { value: game.last })].filter(Boolean).join(" · "),
    })),
  };
  return (
    <GamingTile
      service={service}
      data={shown ?? data}
      texts="retroachievements"
      fields={FIELDS}
      values={values}
      keyPage={KEY_PAGE}
    />
  );
}
