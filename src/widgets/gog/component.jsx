import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import GamingTile from "spdpage/gaming/tile";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["games", "played", "achievements"];
const DEFAULT_FIELDS = ["games", "played", "achievements"];
export const KEY_PAGE = "https://www.gog.com/account/settings/privacy";

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 900000 });
  if (error) return <Container service={service} error={error} />;

  const number = (value) => (Number.isFinite(value) ? t("common.number", { value }) : "-");
  const numbers = data?.numbers;
  const values = data?.player && {
    games: number(numbers?.games),
    played: number(numbers?.played),
    achievements: number(numbers?.achievements),
  };
  return <GamingTile service={service} data={data} texts="gog" fields={FIELDS} values={values} keyPage={KEY_PAGE} />;
}
