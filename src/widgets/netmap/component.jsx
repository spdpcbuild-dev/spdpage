import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const DEFAULT_FIELDS = ["total", "online", "offline", "latency"];

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { data, error } = useWidgetAPI(service.widget, "summary");

  if (error) return <Container service={service} error={error} />;

  const count = (value) => (data ? t("common.number", { value: value ?? 0 }) : undefined);
  const latency = data?.avg_rtt_ms;
  return (
    <Container service={service}>
      <Block label="netmap.total" value={count(data?.total)} />
      <Block label="netmap.online" value={count(data?.online)} />
      <Block label="netmap.offline" value={count(data?.offline)} />
      <Block label="netmap.unhealthy" value={count(data?.unhealthy)} />
      <Block label="netmap.paused" value={count(data?.paused)} />
      <Block
        label="netmap.latency"
        value={
          data &&
          (Number.isFinite(latency)
            ? t("common.ms", { value: latency, style: "unit", unit: "millisecond", maximumFractionDigits: 1 })
            : "-")
        }
      />
    </Container>
  );
}
