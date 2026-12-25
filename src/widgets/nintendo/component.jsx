import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import GamingTile, { useHours } from "spdpage/gaming/tile";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["played", "first", "since"];
const DEFAULT_FIELDS = ["played", "first", "since"];
export const KEY_PAGE = "https://nxapi-auth.fancy.org.uk";

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const hours = useHours("nintendo");
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 60000 });
  if (error) return <Container service={service} error={error} />;

  const numbers = data?.numbers;
  const values = data?.player && {
    played: Number.isFinite(numbers?.played) ? hours(numbers.played) : "-",
    first: numbers?.first ? t("common.date", { value: numbers.first }) : "-",
    since: numbers?.since ? t("common.relativeDate", { value: numbers.since }) : "-",
  };
  return (
    <GamingTile service={service} data={data} texts="nintendo" fields={FIELDS} values={values} keyPage={KEY_PAGE} />
  );
}
