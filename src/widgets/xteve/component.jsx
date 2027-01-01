import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";

export default function Component({ service }) {
  const { t } = useTranslation();

  const { widget } = service;

  const { data: xteveData, error: xteveError } = useWidgetAPI(widget);

  if (xteveError) {
    return <Container service={service} error={xteveError} />;
  }

  if (!xteveData) {
    return (
      <Container service={service}>
        <Block label="xteve.streams_all" />
        <Block label="xteve.streams_active" />
        <Block label="xteve.streams_xepg" />
      </Container>
    );
  }

  return (
    <Container service={service}>
      <Block
        label="xteve.streams_all"
        value={
          Number.isFinite(xteveData["streams.all"]) ? t("common.number", { value: xteveData["streams.all"] }) : null
        }
        metricRaw={xteveData["streams.all"] ?? null}
      />
      <Block
        label="xteve.streams_active"
        value={
          Number.isFinite(xteveData["streams.active"])
            ? t("common.number", { value: xteveData["streams.active"] })
            : null
        }
        metricRaw={xteveData["streams.active"] ?? null}
      />
      <Block
        label="xteve.streams_xepg"
        value={
          Number.isFinite(xteveData["streams.xepg"]) ? t("common.number", { value: xteveData["streams.xepg"] }) : null
        }
        metricRaw={xteveData["streams.xepg"] ?? null}
      />
    </Container>
  );
}
