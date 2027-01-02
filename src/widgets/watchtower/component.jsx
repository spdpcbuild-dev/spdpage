import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

// The Prometheus exporter uses unsigned numeric gauges; the existing proxy returns strings.
export function scanGauge(raw) {
  const valid = typeof raw === "number" || (typeof raw === "string" && /^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(raw));
  const value = valid ? Number(raw) : NaN;
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;

  const { data: watchData, error: watchError } = useWidgetAPI(widget, "watchtower");

  if (watchError) {
    return <Container service={service} error={watchError} />;
  }

  if (!watchData) {
    return (
      <Container service={service}>
        <Block label="watchtower.containers_scanned" />
        <Block label="watchtower.containers_updated" />
        <Block label="watchtower.containers_failed" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      <Block
        label="watchtower.containers_scanned"
        metricRaw={scanGauge(watchData.watchtower_containers_scanned)}
        value={t("common.number", { value: watchData.watchtower_containers_scanned })}
      />
      <Block
        label="watchtower.containers_updated"
        metricRaw={scanGauge(watchData.watchtower_containers_updated)}
        value={t("common.number", { value: watchData.watchtower_containers_updated })}
      />
      <Block
        label="watchtower.containers_failed"
        metricRaw={scanGauge(watchData.watchtower_containers_failed)}
        value={t("common.number", { value: watchData.watchtower_containers_failed })}
      />
    </Container>
  );
}
