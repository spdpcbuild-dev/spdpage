import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";
import GamingTile from "spdpage/gaming/tile";

import { widgetState } from "spdpage/diagnostics";
import { useWidgetMonitor } from "spdpage/widget-monitor";
import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const FIELDS = ["level", "progress", "platinum", "gold", "silver", "bronze", "trophies", "plus", "friends"];
const DEFAULT_FIELDS = ["level", "platinum", "trophies", "plus"];
export const KEY_PAGE = "https://ca.account.sony.com/api/v1/ssocookie";

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary", undefined, { refreshInterval: 60000 });
  useWidgetMonitor("PSN", widgetState({
    error,
    problem: data?.problem,
    ready: Boolean(data?.player),
    keyDays: data?.keyDays,
    loading: data === undefined,
  }));
  if (error) return <Container service={service} error={error} />;

  const number = (value) => (Number.isFinite(value) ? t("common.number", { value }) : "-");
  const values = data?.player && {
    level: number(data.trophies?.level),
    progress: Number.isFinite(data.trophies?.progress) ? t("common.percent", { value: data.trophies.progress }) : "-",
    platinum: number(data.trophies?.platinum),
    gold: number(data.trophies?.gold),
    silver: number(data.trophies?.silver),
    bronze: number(data.trophies?.bronze),
    trophies: number(data.trophies?.total),
    plus: data.player.plus === null ? "-" : t(data.player.plus ? "psn.yes" : "psn.no"),
    friends: number(data.people?.online),
  };
  return <GamingTile service={service} data={data} texts="psn" fields={FIELDS} values={values} keyPage={KEY_PAGE} />;
}
