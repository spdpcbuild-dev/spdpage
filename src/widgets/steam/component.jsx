import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import GamingTile, { useHours } from "spdpage/gaming/tile";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["level", "progress", "games", "played", "lately", "friends"];
const DEFAULT_FIELDS = ["level", "games", "played", "lately"];
export const KEY_PAGE = "https://steamcommunity.com/dev/apikey";

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const hours = useHours("steam");
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 60000 });
  if (error) return <Container service={service} error={error} />;

  const number = (value) => (Number.isFinite(value) ? t("common.number", { value }) : "-");
  const values = data?.player && {
    level: number(data.level?.level),
    progress: Number.isFinite(data.level?.progress) ? t("common.percent", { value: data.level.progress }) : "-",
    games: number(data.library?.games),
    played: data.library ? hours(data.library.minutes) : "-",
    lately: data.library ? hours(data.library.recentMinutes) : "-",
    friends: number(data.people?.online),
  };
  return <GamingTile service={service} data={data} texts="steam" fields={FIELDS} values={values} keyPage={KEY_PAGE} />;
}
