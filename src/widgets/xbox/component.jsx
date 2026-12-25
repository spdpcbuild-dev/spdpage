import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import GamingTile from "spdpage/gaming/tile";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["score", "achievements", "games", "friendsOnline"];
const DEFAULT_FIELDS = ["score", "achievements", "games", "friendsOnline"];
export const KEY_PAGE = "https://xbl.io/console";

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 180000 });
  if (error) return <Container service={service} error={error} />;

  const number = (value) => (Number.isFinite(value) ? t("common.number", { value }) : "-");
  const numbers = data?.numbers;
  const values = data?.player && {
    score: number(numbers?.score),
    achievements: number(numbers?.achievements),
    games: number(numbers?.games),
    friendsOnline: number(numbers?.friendsOnline),
  };
  return <GamingTile service={service} data={data} texts="xbox" fields={FIELDS} values={values} keyPage={KEY_PAGE} />;
}
